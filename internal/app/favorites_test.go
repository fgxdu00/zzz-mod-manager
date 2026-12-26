package app

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/fgxdu00/zzz-mod-configurator/internal/store"
)

func TestFavorites(t *testing.T) {
	a, _, mods := shop(t)
	ctx := t.Context()
	d := finish(t, a, InstallRequest{Mod: 77, Files: []int{700}, Name: "Coat", Category: "Anna"})
	dir := filepath.Join(mods, "Bella", "Hat")
	os.MkdirAll(dir, 0o755)
	os.WriteFile(filepath.Join(dir, "hat.ini"), []byte(jacket), 0o644)
	if a.Mod(d.Key) == nil {
		t.Fatal("not installed")
	}
	for range 2 { // twice is the same as once
		if err := a.SetFavorite(ctx, 77, "", true); err != nil {
			t.Fatal(err)
		}
		if err := a.SetFavorite(ctx, 0, "bella/hat", true); err != nil {
			t.Fatal(err)
		}
	}
	l, err := a.Store.Favorites()
	if err != nil || len(l) != 2 || l[0].Key != "bella/hat" || l[0].Card.Name != "Hat" || l[1].Card.ID != 77 || l[1].Card.Name == "" {
		t.Fatal(l, err)
	}
	for _, bad := range []struct {
		id  int
		key string
	}{{0, ""}, {77, "x"}, {0, "bella/none"}, {-1, ""}} {
		if a.SetFavorite(ctx, bad.id, bad.key, true) == nil {
			t.Error(bad)
		}
	}
	if err := a.SetFavorite(ctx, 77, "", false); err != nil {
		t.Fatal(err)
	}
	if l, _ = a.Store.Favorites(); len(l) != 1 {
		t.Error(l)
	}
}

// A bookmark stays until its mod is installed.
func TestBookmarks(t *testing.T) {
	a, _, _ := shop(t)
	ctx := t.Context()
	marks := func() []store.Favorite {
		t.Helper()
		l, err := a.Store.Bookmarks()
		if err != nil {
			t.Fatal(err)
		}
		return l
	}
	for range 2 {
		if err := a.SetBookmark(ctx, 77, true); err != nil {
			t.Fatal(err)
		}
	}
	if l := marks(); len(l) != 1 || l[0].Card.ID != 77 || l[0].Card.Name == "" {
		t.Fatal(l)
	}
	if l, _ := a.Store.Favorites(); len(l) != 0 {
		t.Error("it got a star too", l)
	}
	if l, err := a.RenewBookmarks(ctx); err != nil || len(l) != 1 {
		t.Error(l, err)
	}
	if a.SetBookmark(ctx, 0, true) == nil {
		t.Error("a mod without a page was bookmarked")
	}
	if err := a.SetBookmark(ctx, 77, false); err != nil || len(marks()) != 0 {
		t.Error(marks(), err)
	}
	if err := a.SetBookmark(ctx, 77, true); err != nil {
		t.Fatal(err)
	}
	if err := a.SetFavorite(ctx, 77, "", true); err != nil {
		t.Fatal(err)
	}
	if d := finish(t, a, InstallRequest{Mod: 77, Files: []int{999}, Name: "Coat", Category: "Anna"}); d.State != "failed" || len(marks()) != 1 {
		t.Error("a failed install took the bookmark", d.State, marks())
	}
	if d := finish(t, a, InstallRequest{Mod: 77, Files: []int{700}, Name: "Coat", Category: "Anna"}); d.State != "done" || len(marks()) != 0 {
		t.Error("still bookmarked after the install", d.State, marks())
	}
	if l, _ := a.Store.Favorites(); len(l) != 1 {
		t.Error("the star is gone", l)
	}
}
