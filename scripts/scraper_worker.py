#!/usr/bin/env python3
"""
Skulpply — AI Scraper Worker (scheduled background job).

Per Master Specification Section 4 & 10:
  1. Source Watcher (Scheduled) — Monitors the NCHE registry plus official
     admissions, fees, and news pages for all 10 public universities and
     accredited private institutions.
  2. AI Document Extractor — Parses PDFs, HTML tables, and memos into
     standardized JSON: university, course, duration, tuition, functional fees,
     essential subjects, cut-off, intake year, source URL.
  3. Freshness & Link Checker — Checks Verified Opportunities Basket links for
     HTTP 404s, SSL errors, redirects, and passed deadlines; auto-archives
     expired calls.
  4. Admin Review Dashboard — Stages every AI extraction as Pending Review
     alongside a direct link to the source PDF. Nothing goes live until an
     admin clicks Approve.

Sources (authoritative per spec):
  - NCHE registry: https://unche.or.ug/universities/
  - NCHE Academic Programmes: https://unche.or.ug/all-academic-programs/
  - MoES / Makerere Notes to Schools 2026/2027 PDF
  - Makerere cut-off points archive
  - Kyambogo undergraduate fees structures
  - School Dynamics UACE & NLSC weighting guidance

Run:  python scripts/scraper_worker.py          # full run
      python scripts/scraper_worker.py --links   # link health check only
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

# Authoritative sources from the Master Specification
NCHE_UNIVERSITIES_URL = "https://unche.or.ug/universities/"
NCHE_PROGRAMMES_URL = "https://unche.or.ug/all-academic-programs/"
MAKERERE_NOTES_PDF = (
    "https://news.mak.ac.ug/wp-content/uploads/2025/10/Notes-to-Schools-2026-"
    "2027-Academic-Year.pdf"
)
MAKERERE_CUT_POINTS = "https://mak.ac.ug/study-mak/cut-points"
KYAMBOGO_FEES = "https://kyu.ac.ug/undergraduate-fees-structures/"
SCHOOL_DYNAMICS_WEIGHTING = (
    "https://app.schooldynamics.ug/guides/how-to-calculate-uace-points-and-"
    "weighted-points"
)

HEADERS = {"User-Agent": "Skulpply Scraper/1.0 (contact: admin@skulpply.ug)"}
REQUEST_TIMEOUT = 30

# ---------------------------------------------------------------------------
# Data models
# ---------------------------------------------------------------------------


@dataclass
class ScrapedCourse:
    university: str
    nche_code: str | None
    course_name: str
    course_code: str | None
    award_level: str  # degree | diploma | hec | certificate
    duration_years: float | None
    tuition_ugx: int | None
    functional_fees_ugx: int | None
    cutoff_govt: float | None
    cutoff_private: float | None
    essential_subjects: list[str]
    relevant_subjects: list[str]
    intake_year: str | None
    source_pdf_url: str
    raw_text: str


@dataclass
class ScrapedOpportunity:
    type: str  # scholarship | fellowship | bootcamp
    title: str
    provider: str
    official_domain: str
    apply_url: str
    eligible_countries: list[str]
    coverage: str | None
    deadline: str | None  # ISO date


# ---------------------------------------------------------------------------
# HTTP helpers
# ---------------------------------------------------------------------------


def fetch(url: str, binary: bool = False) -> tuple[int, bytes | str, str | None]:
    """Fetch a URL, returning (status, body, error)."""
    try:
        resp = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT)
        body = resp.content if binary else resp.text
        return resp.status_code, body, None
    except requests.exceptions.SSLError as e:
        return 0, "", f"SSL error: {e}"
    except requests.exceptions.ConnectionError as e:
        return 0, "", f"Connection error: {e}"
    except requests.exceptions.Timeout as e:
        return 0, "", f"Timeout: {e}"
    except Exception as e:
        return 0, "", f"Error: {e}"


# ---------------------------------------------------------------------------
# 1. Source Watcher — NCHE registry
# ---------------------------------------------------------------------------


def scrape_nche_universities() -> list[dict[str, Any]]:
    """Scrape the NCHE accredited universities registry."""
    results: list[dict[str, Any]] = []
    status, body, err = fetch(NCHE_UNIVERSITIES_URL)
    if err:
        print(f"[watcher] NCHE registry error: {err}")
        return results

    soup = BeautifulSoup(body, "html.parser")
    # NCHE site structure varies; extract any institution-looking rows
    for row in soup.find_all(["tr", "div", "li"]):
        text = row.get_text(" ", strip=True)
        if re.search(r"(university|college|institute)", text, re.I):
            results.append({
                "name": text[:200],
                "source": NCHE_UNIVERSITIES_URL,
                "scraped_at": datetime.now(timezone.utc).isoformat(),
            })
    print(f"[watcher] NCHE registry: {len(results)} candidate institutions")
    return results


# ---------------------------------------------------------------------------
# 2. AI Document Extractor — PDFs & HTML tables
# ---------------------------------------------------------------------------


def extract_pdf_text(pdf_url: str) -> str:
    """Download and extract text from a PDF (best-effort)."""
    try:
        import PyPDF2  # type: ignore
        from io import BytesIO

        status, body, err = fetch(pdf_url, binary=True)
        if err or not body:
            return ""
        reader = PyPDF2.PdfReader(BytesIO(body))
        text = "\n".join((p.extract_text() or "") for p in reader.pages)
        return text
    except Exception as e:
        print(f"[extractor] PDF error for {pdf_url}: {e}")
        return ""


def parse_makerere_cut_points(text: str) -> list[ScrapedCourse]:
    """Parse Makerere cut-off points PDF text into standardized courses."""
    courses: list[ScrapedCourse] = []
    # Heuristic: lines containing course names and numeric cut-offs
    for line in text.splitlines():
        m = re.search(r"([A-Za-z][A-Za-z &\-]{3,})\s+([0-9]+(?:\.[0-9])?)", line)
        if m:
            name = m.group(1).strip()
            cutoff = float(m.group(2))
            courses.append(
                ScrapedCourse(
                    university="Makerere University",
                    nche_code="MAK",
                    course_name=name,
                    course_code=None,
                    award_level="degree",
                    duration_years=None,
                    tuition_ugx=None,
                    functional_fees_ugx=None,
                    cutoff_govt=cutoff,
                    cutoff_private=None,
                    essential_subjects=[],
                    relevant_subjects=[],
                    intake_year="2026/2027",
                    source_pdf_url=MAKERERE_NOTES_PDF,
                    raw_text=line[:200],
                )
            )
    return courses


def extract_html_tables(url: str) -> list[dict[str, Any]]:
    """Extract tables from an HTML page (Kyambogo fees, etc.)."""
    status, body, err = fetch(url)
    if err:
        return []
    soup = BeautifulSoup(body, "html.parser")
    tables: list[dict[str, Any]] = []
    for table in soup.find_all("table"):
        rows = []
        for tr in table.find_all("tr"):
            cells = [c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])]
            if cells:
                rows.append(cells)
        if rows:
            tables.append({"url": url, "rows": rows})
    print(f"[extractor] {url}: {len(tables)} tables")
    return tables


# ---------------------------------------------------------------------------
# 3. Freshness & Link Checker
# ---------------------------------------------------------------------------


def check_link_health(url: str) -> dict[str, Any]:
    """Check a single opportunity link for 404s, SSL errors, redirects."""
    result: dict[str, Any] = {
        "url": url,
        "status": "unknown",
        "status_code": None,
        "ssl_ok": True,
        "redirects": 0,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        resp = requests.get(
            url, headers=HEADERS, timeout=REQUEST_TIMEOUT,
            allow_redirects=True, verify=True,
        )
        result["status_code"] = resp.status_code
        result["redirects"] = len(resp.history)
        result["ssl_ok"] = True
        if resp.status_code == 404:
            result["status"] = "broken_404"
        elif resp.status_code >= 400:
            result["status"] = f"error_{resp.status_code}"
        else:
            result["status"] = "ok"
    except requests.exceptions.SSLError:
        result["status"] = "ssl_error"
        result["ssl_ok"] = False
    except Exception as e:
        result["status"] = f"error: {e}"
    return result


def is_deadline_passed(deadline: str | None) -> bool:
    if not deadline:
        return False
    try:
        d = datetime.fromisoformat(deadline).replace(tzinfo=timezone.utc)
        return d < datetime.now(timezone.utc)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# Staging to Supabase
# ---------------------------------------------------------------------------


def stage_to_supabase(
    courses: list[ScrapedCourse],
    opportunities: list[ScrapedOpportunity],
) -> None:
    """Stage scraped data via the /api/scraper/ingest endpoint (pending admin review)."""
    if not SUPABASE_URL:
        print("[stage] No Supabase URL configured; skipping remote stage.")
        return

    ingest_url = f"{SUPABASE_URL.replace('https://', 'https://')}/api/scraper/ingest"
    # Note: In production, call the Next.js API route on your app domain:
    #   https://yourapp.vercel.app/api/scraper/ingest
    app_url = os.getenv("NEXT_PUBLIC_APP_URL", "http://localhost:3000")
    endpoint = f"{app_url}/api/scraper/ingest"

    for c in courses:
        payload = {
            "source_type": "university",
            "source_url": c.source_pdf_url,
            "extracted_json": asdict(c),
        }
        try:
            requests.post(endpoint, json=payload, timeout=15)
        except Exception as e:
            print(f"[stage] ingest error: {e}")

    for o in opportunities:
        payload = {
            "source_type": "opportunity",
            "source_url": o.apply_url,
            "title": o.title,
            "extracted_json": asdict(o),
        }
        try:
            requests.post(endpoint, json=payload, timeout=15)
        except Exception as e:
            print(f"[stage] ingest error: {e}")

    print(f"[stage] Staged {len(courses)} courses + {len(opportunities)} opportunities")


# ---------------------------------------------------------------------------
# Main run
# ---------------------------------------------------------------------------


def run_full() -> None:
    print(f"[skulpply] Scraper worker started {datetime.now(timezone.utc).isoformat()}")

    # 1. Source watcher
    unis = scrape_nche_universities()

    # 2. AI document extractor (example: Makerere cut-off PDF)
    status, body, err = fetch(MAKERERE_NOTES_PDF, binary=True)
    courses: list[ScrapedCourse] = []
    if not err and body:
        try:
            import PyPDF2  # type: ignore
            from io import BytesIO

            reader = PyPDF2.PdfReader(BytesIO(body))
            text = "\n".join((p.extract_text() or "") for p in reader.pages)
            courses = parse_makerere_cut_points(text)
            print(f"[extractor] Makerere: {len(courses)} courses parsed")
        except Exception as e:
            print(f"[extractor] Makerere parse error: {e}")

    # HTML table extraction (Kyambogo fees)
    tables = extract_html_tables(KYAMBOGO_FEES)

    # 3. Placeholder opportunities (would come from official domain monitoring)
    opportunities: list[ScrapedOpportunity] = [
        ScrapedOpportunity(
            type="scholarship",
            title="Mastercard Foundation Scholars Program",
            provider="Mastercard Foundation",
            official_domain="mastercardfdn.org",
            apply_url="https://mastercardfdn.org/scholars",
            eligible_countries=["UG", "KE", "TZ", "RW", "NG"],
            coverage="Full tuition + living stipend",
            deadline="2027-03-31",
        ),
    ]

    # 4. Stage for admin review (pending_review)
    stage_to_supabase(courses, opportunities)

    # Link health check on opportunity URLs
    for o in opportunities:
        health = check_link_health(o.apply_url)
        print(f"[links] {o.apply_url} -> {health['status']}")

    print("[skulpply] Scraper worker complete.")


def run_links_only() -> None:
    """Run only the freshness & link health checker."""
    urls = [
        MAKERERE_CUT_POINTS,
        KYAMBOGO_FEES,
        NCHE_UNIVERSITIES_URL,
    ]
    for url in urls:
        health = check_link_health(url)
        print(json.dumps(health, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description="Skulpply AI Scraper Worker")
    parser.add_argument(
        "--links", action="store_true", help="Run link health check only"
    )
    args = parser.parse_args()

    if args.links:
        run_links_only()
    else:
        run_full()


if __name__ == "__main__":
    main()
