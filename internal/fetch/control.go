package fetch

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"time"
)

// Level is how much a control disturbs, which decides what it asks of the
// owner before it is sent (docs/screens/controls.md, Levels).
type Level string

// The three levels. A gentle control changes nothing anyone using the homelab
// would notice, or undoes itself; a disruptive one interrupts something for a
// moment; a stopping one stops something until someone starts it again.
const (
	Gentle     Level = "gentle"
	Disruptive Level = "disruptive"
	Stopping   Level = "stopping"
)

// Outcome is what a control's check says, after reading the source again: the
// source's own answer to whether the change happened, never the answer to the
// request alone (ADR 0021).
type Outcome struct {
	// Done says the source now shows the change.
	Done bool
	// Said is what the source says now, as a key of the page's words and
	// its arguments, such as "docker.control.restart.done".
	Said string
	Args map[string]any
}

// Control is one change an adapter may ask its source for, in the fixed list
// beside the adapter (ADR 0021). It is a method and a path under the
// source's address, and nothing else: Do sends only what the source's list
// holds.
type Control struct {
	// ID names it in the config's grant and in the record, such as restart.
	ID    string
	Level Level
	// Method is POST, PUT or PATCH: a control never deletes anything.
	Method string
	// Path begins with /, and holds {thing} once where the thing's own
	// identifier goes, escaped, so that nothing it holds can leave the path.
	Path string
	// Kind is the kind of thing it acts on, such as guest.
	Kind string
	// Undo is the ID of the control in the same list that takes it back, or
	// none where it can't be.
	Undo string
	// Within is how long Overlook waits for the source to show the change,
	// where the service's usual time is too short, such as a guest shutting
	// down.
	Within time.Duration
	// Where, when set, finds what {thing} stands for by reading the source:
	// the path's parts in order, each escaped here, joined with /. It is for a
	// source whose address for a thing holds more than the thing's own
	// identifier, such as a guest's node and kind. It reads only.
	Where func(ctx context.Context, s Source, thing string) ([]string, error)
	// Check reads the source again, for thing, and says whether the change
	// happened. Overlook asks it until it says done or the time given for
	// it is out.
	Check func(ctx context.Context, s Source, thing string) Outcome
}

// path is the control's path for thing.
func (c Control) path(thing string) string {
	return strings.Replace(c.Path, "{thing}", url.PathEscape(thing), 1)
}

// sending is the key of the context a control's request goes under, which
// only Do can set: the guard lets a request that isn't a read through only
// when it is exactly the one Do is sending.
type sending struct{}

// CanWrite says whether the source has a key that can write and a list to
// send with it. An adapter whose one key reads and writes says so by setting
// Write to its Header; where the config has a second key, it sets Write from
// that, and with none, no control is offered (ADR 0021).
func (s Source) CanWrite() bool { return len(s.Controls) > 0 && len(s.Write) > 0 }

// CheckControls refuses a list that holds a change that is never allowed,
// such as a DELETE, or one that couldn't be sent.
func (s Source) CheckControls() error {
	for i, c := range s.Controls {
		switch {
		case c.ID == "":
			return fmt.Errorf("control %d has no id", i)
		case slices.IndexFunc(s.Controls[:i], func(o Control) bool { return o.ID == c.ID }) >= 0:
			return fmt.Errorf("control %s is listed twice", c.ID)
		case c.Check == nil:
			return fmt.Errorf("control %s has no check: the source is read again to see that it happened", c.ID)
		case c.Level != Gentle && c.Level != Disruptive && c.Level != Stopping:
			return fmt.Errorf("control %s has no level", c.ID)
		case c.Method != http.MethodPost && c.Method != http.MethodPut && c.Method != http.MethodPatch:
			return fmt.Errorf("control %s sends %s, which no control may", c.ID, c.Method)
		case !strings.HasPrefix(c.Path, "/") || strings.Count(c.Path, "{thing}") > 1:
			return fmt.Errorf("control %s: a path begins with / and holds {thing} once at most", c.ID)
		case c.Undo != "" && !slices.ContainsFunc(s.Controls, func(o Control) bool { return o.ID == c.Undo }):
			return fmt.Errorf("control %s is undone by %s, which isn't listed", c.ID, c.Undo)
		}
	}
	return nil
}

// Do sends control c for thing, if the source's list holds exactly it and the
// source has a key that can write, with that key and none other. It sends
// nothing else: the client refuses every other request that isn't a read.
// Its error is short and never holds the address or a key.
// ponytail: a source that logs in, and a control with a body, aren't sent
// yet; the first control that needs one adds it, with its own test.
func (s Source) Do(ctx context.Context, c Control, thing string) error {
	if s.client == nil {
		return errors.New("a source used before its Check")
	}
	if !slices.ContainsFunc(s.Controls, func(l Control) bool {
		return l.ID == c.ID && l.Method == c.Method && l.Path == c.Path
	}) {
		return errors.New("a control that isn't in the source's list")
	}
	if !s.CanWrite() {
		return errors.New("the source has no key that can write")
	}
	if s.Login != nil {
		return errors.New("a source that logs in can't take a control yet")
	}
	path := c.path(thing)
	if c.Where != nil {
		parts, err := c.Where(ctx, s, thing)
		if err != nil || len(parts) == 0 {
			return errors.New("the source doesn't show that thing")
		}
		for i, p := range parts {
			parts[i] = url.PathEscape(p)
		}
		path = strings.Replace(c.Path, "{thing}", strings.Join(parts, "/"), 1)
	}
	at, err := s.at(path)
	if err != nil {
		return err
	}
	ctx = context.WithValue(ctx, sending{}, c.Method+" "+at)
	req, err := http.NewRequestWithContext(ctx, c.Method, at, nil)
	if err != nil {
		return errors.New("bad url")
	}
	for k, vs := range s.Write {
		req.Header[http.CanonicalHeaderKey(k)] = vs
	}
	_, _, err = doAccepting(s.client, req, func(code int) bool { return code >= 200 && code < 300 })
	return err
}
