import os
import re
from pathlib import Path
from googleapiclient.discovery import build
from dotenv import load_dotenv

# Resolve backend/.env reliably inside OneDrive
BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(dotenv_path=BASE_DIR / ".env")

LANGUAGE_MAP = {
    "en": "English",
    "hi": "Hindi",
    "bn": "Bengali",
    "ta": "Tamil",
    "te": "Telugu",
    "mr": "Marathi",
    "es": "Spanish",
}


def _parse_iso_duration(iso_dur: str) -> int:
    """Convert ISO 8601 duration (e.g., 'PT1H12M30S') to total seconds."""
    match = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso_dur)
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds


def search_videos(query: str, language: str = "en", max_results: int = 3) -> list[dict]:
    """Search YouTube for educational videos on a topic."""
    api_key = os.getenv("YOUTUBE_API_KEY")
    if not api_key:
        raise ValueError(f"YOUTUBE_API_KEY not found. Checked: {BASE_DIR / '.env'}")

    youtube = build("youtube", "v3", developerKey=api_key)

    # Normalize language: support both "hi" and "Hindi"
    lang_code = language.lower()[:2] if len(language) > 2 else language.lower()
    for code, name in LANGUAGE_MAP.items():
        if language.lower() in (code, name.lower()):
            lang_code = code
            lang_name = name
            break
    else:
        lang_name = language

    search_query = f"{query} tutorial" if lang_code == "en" else f"{query} tutorial in {lang_name}"

    try:
        response = youtube.search().list(
            q=search_query,
            part="snippet",
            type="video",
            maxResults=max_results,
            videoDuration="medium",       # 4-20 min
            relevanceLanguage=lang_code,
        ).execute()

        video_ids = [item["id"]["videoId"] for item in response.get("items", [])]
        if not video_ids:
            return []

        details = youtube.videos().list(
            id=",".join(video_ids),
            part="contentDetails,snippet",
        ).execute()

        results = []
        for item in details.get("items", []):
            iso_dur = item["contentDetails"]["duration"]
            thumbnails = item["snippet"]["thumbnails"]
            thumb_url = (
                thumbnails.get("medium", {}).get("url")
                or thumbnails.get("default", {}).get("url", "")
            )

            results.append({
                "youtube_id": item["id"],
                "title": item["snippet"]["title"],
                "channel": item["snippet"]["channelTitle"],
                "thumbnail_url": thumb_url,
                "duration_seconds": _parse_iso_duration(iso_dur),
                "language": lang_code,
            })
        return results
    except Exception as e:
        print(f"YouTube API error: {e}")
        return []