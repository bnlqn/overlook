// Package immich reads Immich, the photos: how many each person keeps, what
// each uploaded this week and the space they take, then Immich's version and
// its jobs.
package immich

import (
	"cmp"
	"context"
	"errors"
	"net/http"
	"net/url"
	"slices"
	"sync"
	"time"

	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// Area is the adapter's home area.
const Area = "apps"

// Adapter says what this adapter is, for the config and its test.
var Adapter = snapshot.Adapter[Config]{Key: "immich", Area: Area, Read: Read}

// Config is one Immich, under sources.immich in overlook.yaml.
type Config struct {
	Name string `yaml:"name" setup:"text,optional"`
	// URL is where Overlook reads Immich, such as http://immich:2283.
	URL string `yaml:"url" setup:"text" example:"http://immich.example.com:2283"`
	// Key is an API key with the read permissions the README names.
	Key string `yaml:"key" setup:"key"`

	source fetch.Source
}

// Check fills c's defaults and refuses what can't work.
func (c *Config) Check() error {
	c.source = fetch.Source{URL: c.URL, Header: http.Header{"X-Api-Key": {c.Key}}}
	if err := c.source.Check(); err != nil {
		return err
	}
	if c.Key == "" {
		return errors.New("key is missing")
	}
	c.Name = cmp.Or(c.Name, "Immich")
	return nil
}

// statistics is Immich's answer at /api/server/statistics: everyone's photos
// and videos, then each person's.
type statistics struct {
	Photos int64 `json:"photos"`
	Videos int64 `json:"videos"`
	Usage  int64 `json:"usage"` // bytes
	People []struct {
		ID     string `json:"userId"`
		Name   string `json:"userName"`
		Photos int64  `json:"photos"`
		Videos int64  `json:"videos"`
		Usage  int64  `json:"usage"`
	} `json:"usageByUser"`
}

// storage is Immich's answer at /api/server/storage: the disk its library is
// on.
type storage struct {
	Size int64 `json:"diskSizeRaw"`
	Used int64 `json:"diskUseRaw"`
}

// version is Immich's answer at /api/server/about, its own version, and at
// /api/server/version-check, the newest released, empty while it checks for
// none.
type version struct {
	Version        string `json:"version"`
	ReleaseVersion string `json:"releaseVersion"`
}

// queue is one of Immich's answers at /api/queues.
type queue struct {
	Name       string `json:"name"`
	Statistics struct {
		Active  int64 `json:"active"`
		Waiting int64 `json:"waiting"`
	} `json:"statistics"`
}

// heatmap is Immich's answer at /api/admin/users/{id}/calendar-heatmap: how
// many one person uploaded in some days, and on each.
type heatmap struct {
	TotalCount int64 `json:"totalCount"`
	Series     []struct {
		Date  string `json:"date"`
		Count int64  `json:"count"`
	} `json:"series"`
}

// Read reads the Immich at c. Its statistics are all it needs: any other read
// that fails leaves out what it would have shown.
func Read(ctx context.Context, c Config, now time.Time) (snapshot.Parts, error) {
	get := func(path string, v any) bool { return c.source.JSON(ctx, path, v) == nil }

	var (
		stats    statistics
		err      error
		disk     storage
		hasDisk  bool
		about    version
		hasAbout bool
		release  version
		queues   []queue
		hasQueue bool
		wg       sync.WaitGroup
	)
	wg.Go(func() { err = c.source.JSON(ctx, "/api/server/statistics", &stats) })
	wg.Go(func() { hasDisk = get("/api/server/storage", &disk) })
	wg.Go(func() { hasAbout = get("/api/server/about", &about) })
	wg.Go(func() { get("/api/server/version-check", &release) })
	wg.Go(func() { hasQueue = get("/api/queues", &queues) })
	wg.Wait()
	if err != nil {
		return snapshot.Parts{}, err
	}

	// What each person uploaded in the 7 days to today, by Immich's days,
	// which are UTC's. A person whose read fails goes without it.
	today := now.UTC()
	days := url.Values{"from": {today.AddDate(0, 0, -6).Format(time.DateOnly)}, "to": {today.Format(time.DateOnly)}, "type": {"Upload"}}.Encode()
	week := make([]*heatmap, len(stats.People))
	for i, p := range stats.People {
		wg.Go(func() {
			var counts heatmap
			if get("/api/admin/users/"+url.PathEscape(p.ID)+"/calendar-heatmap?"+days, &counts) {
				week[i] = &counts
			}
		})
	}
	wg.Wait()

	rows := []snapshot.Row{}
	var everyone int64
	for i, p := range stats.People {
		r := snapshot.Row{Title: snapshot.Text{Name: p.Name}, Detail: snapshot.Msg("immich.person", map[string]any{"photos": p.Photos, "videos": p.Videos, "usage": p.Usage})}
		if week[i] != nil {
			r.Value = snapshot.Msg("immich.this_week", map[string]any{"n": week[i].TotalCount})
			everyone += week[i].TotalCount
		}
		rows = append(rows, r)
	}
	if hasDisk && disk.Size > 0 {
		rows = append(rows, snapshot.Row{
			Title:  snapshot.Text{Key: "immich.space"},
			Value:  snapshot.Msg("immich.space_used", map[string]any{"used": disk.Used, "size": disk.Size}),
			Detail: snapshot.Msg("immich.space_photos", map[string]any{"usage": stats.Usage}),
			Meter:  &snapshot.Meter{Used: float64(disk.Used), Total: float64(disk.Size)},
		})
	}
	if hasAbout {
		r := snapshot.Row{Title: snapshot.Text{Name: c.Name}, Value: &snapshot.Text{Name: about.Version}}
		switch release.ReleaseVersion {
		case "":
		case about.Version:
			r.Detail = snapshot.Msg("immich.current", nil)
		default:
			r.Detail, r.Tone = snapshot.Msg("version.newer", map[string]any{"version": release.ReleaseVersion}), "orange"
		}
		rows = append(rows, r)
	}
	if hasQueue {
		idle := true
		for _, q := range queues {
			if n := q.Statistics.Active + q.Statistics.Waiting; n > 0 {
				rows = append(rows, snapshot.Row{Title: snapshot.Text{Key: "immich.jobs_of", Args: map[string]any{"name": q.Name}}, Value: snapshot.Msg("immich.queued", map[string]any{"n": n})})
				idle = false
			}
		}
		if idle {
			rows = append(rows, snapshot.Row{Title: snapshot.Text{Key: "immich.jobs"}, Value: snapshot.Msg("immich.idle", nil), Detail: snapshot.Msg("immich.nothing_waiting", nil)})
		}
	}

	// Today's figure is everyone's photos and videos, with what they
	// uploaded this week and each of its days if every person's read
	// answered, and, when there's
	// more than one person, each one's share of the room they take.
	figure := snapshot.Figure{Area: Area, Icon: "photos", Label: snapshot.Text{Key: "immich.photos"}, Value: float64(stats.Photos + stats.Videos)}
	if slices.Contains(week, nil) {
		figure.Detail = snapshot.Msg("immich.videos", map[string]any{"n": stats.Videos})
	} else {
		figure.Detail = snapshot.Msg("immich.this_week", map[string]any{"n": everyone})
		figure.Added = added(week, today)
	}
	if len(stats.People) > 1 && stats.Usage > 0 {
		for i, p := range stats.People {
			rows := []snapshot.Row{
				{Title: snapshot.Text{Key: "immich.photos"}, Value: snapshot.Number(p.Photos)},
				{Title: snapshot.Text{Key: "immich.videos_title"}, Value: snapshot.Number(p.Videos)},
				{Title: snapshot.Text{Key: "immich.space"}, Value: snapshot.Bytes(p.Usage)},
			}
			if week[i] != nil {
				rows = append(rows, snapshot.Row{Title: snapshot.Text{Key: "immich.week"}, Value: snapshot.Msg("immich.plus", map[string]any{"n": week[i].TotalCount})})
			}
			figure.Shares = append(figure.Shares, snapshot.Share{Label: snapshot.Text{Name: p.Name}, Value: float64(p.Usage), Rows: rows})
		}
	}
	return snapshot.Parts{
		Sections: []snapshot.Section{{Area: Area, Title: snapshot.Text{Key: "immich.photos"}, Rows: rows}},
		Figures:  []snapshot.Figure{figure},
	}, nil
}

// added is how many everyone uploaded on each of the 7 days to today, or nil
// where an answer gives no days. A day one leaves out had none.
func added(week []*heatmap, today time.Time) *snapshot.Added {
	if slices.ContainsFunc(week, func(h *heatmap) bool { return len(h.Series) == 0 }) {
		return nil
	}
	days := make([]float64, 7)
	for i := range days {
		date := today.AddDate(0, 0, i-len(days)+1).Format(time.DateOnly)
		for _, person := range week {
			for _, d := range person.Series {
				if d.Date == date {
					days[i] += float64(d.Count)
				}
			}
		}
	}
	return &snapshot.Added{Label: snapshot.Text{Key: "immich.added"}, Days: days}
}
