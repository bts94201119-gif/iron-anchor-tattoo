from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"
TEMPLATES_DIR = BASE_DIR / "templates"

app = FastAPI(
    title="鐵錨刺青社｜美式傳統刺青店",
    description="FastAPI + Jinja2 + JSON 美式刺青工作室官網",
    version="2.0.0",
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

STATUS_CLASS_MAP = {
    "認領圖-可認領": "status-available",
    "認領圖-已預訂": "status-reserved",
    "認領圖-已認領": "status-claimed",
    "已完成作品": "status-completed",
}


def load_json(filename: str) -> Any:
    path = DATA_DIR / filename
    with path.open("r", encoding="utf-8") as fp:
        return json.load(fp)


def get_studio() -> dict[str, Any]:
    return load_json("studio.json")


def get_artists() -> list[dict[str, Any]]:
    return load_json("artists.json")


def get_works() -> list[dict[str, Any]]:
    return load_json("works.json")


def enrich_works(
    works: list[dict[str, Any]],
    artists_by_slug: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    enriched: list[dict[str, Any]] = []
    for work in works:
        artist = artists_by_slug.get(work["artist"], {})
        item = dict(work)
        item["artist_name"] = artist.get("name", work["artist"])
        item["artist_romaji"] = artist.get("romaji", "")
        item["artist_seal"] = artist.get("seal", "")
        item["status_class"] = STATUS_CLASS_MAP.get(work["status"], "status-completed")
        item["is_bookable"] = work["status"] == "認領圖-可認領"
        enriched.append(item)
    return enriched


def filter_works(
    works: list[dict[str, Any]],
    style: str | None = None,
    placement: str | None = None,
    color: str | None = None,
    status: str | None = None,
    artist: str | None = None,
) -> list[dict[str, Any]]:
    result = works
    if style:
        result = [w for w in result if w["style"] == style]
    if placement:
        result = [w for w in result if w["placement"] == placement]
    if color:
        result = [w for w in result if w["color"] == color]
    if status:
        result = [w for w in result if w["status"] == status]
    if artist:
        result = [w for w in result if w["artist"] == artist]
    return result


@app.exception_handler(404)
async def not_found_handler(request: Request, exc: HTTPException) -> HTMLResponse | JSONResponse:
    if request.url.path.startswith("/api/"):
        return JSONResponse(status_code=404, content={"detail": "找不到指定的資源"})
    studio = get_studio()
    return templates.TemplateResponse(
        request=request,
        name="404.html",
        context={
            "studio": studio,
            "active_page": "",
            "page_title": f"找不到頁面｜{studio['name']}",
        },
        status_code=404,
    )


@app.get("/", response_class=HTMLResponse)
async def home(request: Request) -> HTMLResponse:
    studio = get_studio()
    artists = get_artists()
    artists_by_slug = {a["slug"]: a for a in artists}
    works = enrich_works(get_works(), artists_by_slug)
    featured_works = [w for w in works if w.get("featured")][:6]
    available_count = sum(1 for w in works if w["status"] == "認領圖-可認領")
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "studio": studio,
            "artists": artists,
            "featured_works": featured_works,
            "total_works": len(works),
            "available_count": available_count,
            "active_page": "home",
            "page_title": f"{studio['name']}｜{studio['tagline']}",
        },
    )


@app.get("/works", response_class=HTMLResponse)
async def works_page(
    request: Request,
    style: str | None = Query(default=None),
    placement: str | None = Query(default=None),
    color: str | None = Query(default=None),
    status: str | None = Query(default=None),
    artist: str | None = Query(default=None),
) -> HTMLResponse:
    studio = get_studio()
    artists = get_artists()
    artists_by_slug = {a["slug"]: a for a in artists}
    all_works = enrich_works(get_works(), artists_by_slug)
    filtered = filter_works(
        all_works,
        style=style,
        placement=placement,
        color=color,
        status=status,
        artist=artist,
    )
    return templates.TemplateResponse(
        request=request,
        name="works.html",
        context={
            "studio": studio,
            "artists": artists,
            "works": filtered,
            "all_works_count": len(all_works),
            "active_filters": {
                "style": style or "",
                "placement": placement or "",
                "color": color or "",
                "status": status or "",
                "artist": artist or "",
            },
            "active_page": "works",
            "page_title": f"作品與認領圖｜{studio['name']}",
        },
    )


@app.get("/artists", response_class=HTMLResponse)
async def artists_page(request: Request) -> HTMLResponse:
    studio = get_studio()
    artists = get_artists()
    works = get_works()
    work_counts: dict[str, int] = {}
    available_counts: dict[str, int] = {}
    for work in works:
        slug = work["artist"]
        work_counts[slug] = work_counts.get(slug, 0) + 1
        if work["status"] == "認領圖-可認領":
            available_counts[slug] = available_counts.get(slug, 0) + 1

    artists_enriched = []
    for artist in artists:
        item = dict(artist)
        item["work_count"] = work_counts.get(artist["slug"], 0)
        item["available_count"] = available_counts.get(artist["slug"], 0)
        artists_enriched.append(item)

    return templates.TemplateResponse(
        request=request,
        name="artists.html",
        context={
            "studio": studio,
            "artists": artists_enriched,
            "active_page": "artists",
            "page_title": f"刺青師一覽｜{studio['name']}",
        },
    )


@app.get("/artists/{slug}", response_class=HTMLResponse)
async def artist_detail(request: Request, slug: str) -> HTMLResponse:
    studio = get_studio()
    artists = get_artists()
    artists_by_slug = {a["slug"]: a for a in artists}
    artist = artists_by_slug.get(slug)
    if not artist:
        raise HTTPException(status_code=404, detail="找不到該刺青師")

    works = enrich_works(get_works(), artists_by_slug)
    artist_works = [w for w in works if w["artist"] == slug]
    other_artists = [a for a in artists if a["slug"] != slug]
    return templates.TemplateResponse(
        request=request,
        name="artist_detail.html",
        context={
            "studio": studio,
            "artist": artist,
            "works": artist_works,
            "other_artists": other_artists,
            "active_page": "artists",
            "page_title": f"{artist['name']}｜{studio['name']}",
        },
    )


@app.get("/booking", response_class=HTMLResponse)
async def booking_page(
    request: Request,
    artist: str | None = Query(default=None),
    work: str | None = Query(default=None),
) -> HTMLResponse:
    studio = get_studio()
    artists = get_artists()
    artists_by_slug = {a["slug"]: a for a in artists}
    works = enrich_works(get_works(), artists_by_slug)

    selected_work = next((w for w in works if w["id"] == work), None) if work else None
    selected_artist = artist or (selected_work["artist"] if selected_work else "")

    return templates.TemplateResponse(
        request=request,
        name="booking.html",
        context={
            "studio": studio,
            "artists": artists,
            "works": works,
            "selected_artist": selected_artist,
            "selected_work": selected_work,
            "active_page": "booking",
            "page_title": f"預約諮詢｜{studio['name']}",
        },
    )


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    studio = get_studio()
    return {"status": "ok", "studio": studio["name"], "version": app.version}


@app.get("/api/artists")
async def api_artists() -> list[dict[str, Any]]:
    return get_artists()


@app.get("/api/works")
async def api_works(
    style: str | None = Query(default=None),
    placement: str | None = Query(default=None),
    color: str | None = Query(default=None),
    status: str | None = Query(default=None),
    artist: str | None = Query(default=None),
) -> dict[str, Any]:
    artists_by_slug = {a["slug"]: a for a in get_artists()}
    all_works = enrich_works(get_works(), artists_by_slug)
    filtered = filter_works(
        all_works,
        style=style,
        placement=placement,
        color=color,
        status=status,
        artist=artist,
    )
    return {"count": len(filtered), "total": len(all_works), "items": filtered}
