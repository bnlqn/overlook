// Package access knows whether the one who asks is the owner, by the
// password whose hash is in .env (ADR 0023). A signed-in owner holds a
// cookie signed with a key that lives as long as the process, since Overlook
// has no memory yet to keep it in (ADR 0022). The password is never logged,
// and nothing here prints a hash or a cookie.
package access

import (
	"crypto/hmac"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	scheme = "pbkdf2-sha256"
	// iterations is OWASP's figure for PBKDF2 with SHA-256; a hash carries its
	// own, so that it can be raised later without locking anyone out.
	iterations = 600_000
	maxIter    = 5_000_000
	// Cookie is the session's cookie.
	Cookie = "overlook_session"
	// session is how long a sign-in lasts: the plan's 12 hours (docs/screens/settings.md, Sign in).
	session = 12 * time.Hour
	// tokenLife is how long the sign-in page's token against forged requests lasts.
	tokenLife = time.Hour
)

var b64 = base64.RawURLEncoding

// Hash makes the line for .env from a password: the scheme, the iterations,
// a fresh salt and the key, joined with colons, which a .env or a compose
// file takes as they are, unlike a dollar sign.
func Hash(password string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key, err := pbkdf2.Key(sha256.New, password, salt, iterations, 32)
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%s:%d:%s:%s", scheme, iterations, b64.EncodeToString(salt), b64.EncodeToString(key)), nil
}

func parse(hash string) (n int, salt, key []byte, err error) {
	p := strings.Split(hash, ":")
	if len(p) != 4 || p[0] != scheme {
		return 0, nil, nil, errors.New("isn't a hash that `overlook password` made")
	}
	if n, err = strconv.Atoi(p[1]); err != nil || n < 1 || n > maxIter {
		return 0, nil, nil, errors.New("has an iteration count out of range")
	}
	if salt, err = b64.DecodeString(p[2]); err != nil || len(salt) == 0 {
		return 0, nil, nil, errors.New("has a salt that isn't base64")
	}
	if key, err = b64.DecodeString(p[3]); err != nil || len(key) == 0 {
		return 0, nil, nil, errors.New("has a key that isn't base64")
	}
	return n, salt, key, nil
}

// Check says why a hash is not one, without saying what it is.
func Check(hash string) error {
	_, _, _, err := parse(hash)
	return err
}

// Verify compares a password with a hash, in constant time.
func Verify(hash, password string) bool {
	n, salt, key, err := parse(hash)
	if err != nil {
		return false
	}
	got, err := pbkdf2.Key(sha256.New, password, salt, n, len(key))
	return err == nil && subtle.ConstantTimeCompare(got, key) == 1
}

// Guard signs the owner in with the password a hash stands for.
type Guard struct {
	hash string
	key  []byte
	now  func() time.Time

	mu    sync.Mutex
	wrong int
	until time.Time
}

// New makes a guard for hash, with a key of its own.
func New(hash string) *Guard {
	key := make([]byte, 32)
	if _, err := rand.Read(key); err != nil {
		panic(err) // the system has no randomness: nothing safe can be done
	}
	return &Guard{hash: hash, key: key, now: time.Now}
}

func (g *Guard) sign(s string) string {
	m := hmac.New(sha256.New, g.key)
	m.Write([]byte(s))
	return b64.EncodeToString(m.Sum(nil))
}

// seal is s with its signature; open gives s back, if its signature is ours.
func (g *Guard) seal(s string) string { return s + "." + g.sign(s) }

func (g *Guard) open(v string) (string, bool) {
	i := strings.LastIndexByte(v, '.')
	if i < 0 {
		return "", false
	}
	return v[:i], subtle.ConstantTimeCompare([]byte(g.sign(v[:i])), []byte(v[i+1:])) == 1
}

// stamp is a signed time, for a token or a cookie to expire by.
func (g *Guard) stamp(life time.Duration, nonce bool) string {
	s := strconv.FormatInt(g.now().Add(life).Unix(), 10)
	if nonce {
		b := make([]byte, 8)
		_, _ = rand.Read(b)
		s += "-" + b64.EncodeToString(b)
	}
	return g.seal(s)
}

func (g *Guard) live(v string) bool {
	s, ok := g.open(v)
	if !ok {
		return false
	}
	exp, _, _ := strings.Cut(s, "-")
	n, err := strconv.ParseInt(exp, 10, 64)
	return err == nil && g.now().Unix() < n
}

// Token is what the sign-in page carries back with the password, so that a
// request another website forges has none.
func (g *Guard) Token() string { return g.stamp(tokenLife, true) }

// CheckToken says whether a token is one this guard made, still in date.
func (g *Guard) CheckToken(t string) bool { return g.live(t) }

// ErrWrong is a wrong password; ErrWait, a try made inside the wait one began.
var (
	ErrWrong = errors.New("wrong password")
	ErrWait  = errors.New("wait")
)

// Signin takes a password. A wrong one makes the next try wait twice as long,
// from a second to a minute; inside a wait every try is refused, the right
// password too, with how long is left.
// ponytail: one count for everyone, since there is one owner; a stranger's
// tries can keep the owner waiting. Count by address if that ever happens.
func (g *Guard) Signin(password string) (*http.Cookie, time.Duration, error) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if left := g.until.Sub(g.now()); left > 0 {
		return nil, left, ErrWait
	}
	if !Verify(g.hash, password) {
		g.wrong++
		wait := min(time.Second<<min(g.wrong-1, 6), time.Minute)
		g.until = g.now().Add(wait)
		return nil, wait, ErrWrong
	}
	g.wrong = 0
	return &http.Cookie{ //nolint:gosec // Secure is the server's to set: only it knows whether the page came over HTTPS
		Name: Cookie, Value: g.stamp(session, false), Path: "/",
		Expires: g.now().Add(session), HttpOnly: true, SameSite: http.SameSiteStrictMode,
	}, 0, nil
}

// Signed says whether the request comes from the owner, signed in.
func (g *Guard) Signed(r *http.Request) bool {
	c, err := r.Cookie(Cookie)
	return err == nil && g.live(c.Value)
}
