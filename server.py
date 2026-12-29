#!/usr/bin/env python3
"""
Debate Hub - Localhost Web Server (Zero-Dependency Preview Backend)
Mirrors all rules from src/DebateHub.java with JSON persistence and REST API.
Student: B. Abhishek | CSE - Cyber Security | Narsimha Reddy Engineering College
"""

from __future__ import annotations

import json
import os
import re
import sys
import threading
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
DATA_DIR = BASE_DIR / "data"
DATA_FILE = DATA_DIR / "debatehub_data.json"

STATE_LOCK = threading.Lock()

ABUSIVE_TERMS = [
    "idiot", "stupid", "dumb", "moron", "fool", "loser", "shut up",
    "trash", "hate", "abusive", "useless", "jerk", "bastard", "damn",
    "hell", "crap", "bullshit", "shit", "fuck", "asshole", "bitch",
    "scum", "pathetic", "clown", "nonsense",
]

HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8000"))


def now_label() -> str:
    return datetime.now().strftime("%d %b %Y, %H:%M")


def normalize_text(text: str) -> str:
    table = str.maketrans({
        "0": "o",
        "1": "i",
        "3": "e",
        "4": "a",
        "@": "a",
        "$": "s",
        "5": "s",
    })
    cleaned = text.lower().translate(table)
    cleaned = re.sub(r"[^a-z\s]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def contains_abusive_language(text: str) -> bool:
    normalized = normalize_text(text)
    for term in ABUSIVE_TERMS:
        if re.search(r"\b" + re.escape(term) + r"\b", normalized):
            return True
    return False


def build_seed_state() -> dict[str, Any]:
    return {
        "nextParticipantId": 5,
        "nextTopicId": 3,
        "nextArgumentId": 7,
        "securityStats": {
            "abusiveBlocked": 0,
            "selfVoteBlocked": 0,
            "duplicateVoteBlocked": 0,
        },
        "securityLogs": [
            {
                "id": 1,
                "type": "INFO",
                "message": "Moderation filter, self-vote guard, and duplicate-vote guard are active.",
                "actor": "System",
                "timestamp": now_label(),
            }
        ],
        "participants": [
            {"id": "P1", "name": "B. Abhishek", "department": "CSE - Cyber Security"},
            {"id": "P2", "name": "Ananya Reddy", "department": "CSE - Cyber Security"},
            {"id": "P3", "name": "Karthik Rao", "department": "CSE - AI & ML"},
            {"id": "P4", "name": "Meghana Nair", "department": "CSE - Data Science"},
        ],
        "topics": [
            {
                "id": 1,
                "title": "Should AI Tools Be Allowed During Engineering Exams?",
                "category": "Education & AI",
                "description": "Evaluating whether permitting AI assistants in open-book college exams prepares students for industry or weakens core problem-solving skills.",
                "createdBy": "B. Abhishek",
                "createdAt": "29 Dec 2026, 10:15",
                "teamMembers": {
                    "P1": "FOR",
                    "P2": "AGAINST",
                    "P3": "FOR",
                    "P4": "AGAINST",
                },
                "arguments": [
                    {
                        "id": 1,
                        "authorId": "P1",
                        "authorName": "B. Abhishek",
                        "authorDept": "CSE - Cyber Security",
                        "team": "FOR",
                        "content": "Open-problem exams with AI mirror real engineering environments and push faculty to test system design, security analysis, and verification instead of rote syntax.",
                        "voterIds": ["P3", "P4"],
                        "createdAt": "29 Dec 2026, 10:22",
                    },
                    {
                        "id": 2,
                        "authorId": "P2",
                        "authorName": "Ananya Reddy",
                        "authorDept": "CSE - Cyber Security",
                        "team": "AGAINST",
                        "content": "Strong fundamentals in data structures, networking, and secure coding must be verified independently; over-reliance on AI hides gaps that cause critical vulnerabilities later.",
                        "voterIds": ["P1"],
                        "createdAt": "29 Dec 2026, 10:28",
                    },
                    {
                        "id": 3,
                        "authorId": "P3",
                        "authorName": "Karthik Rao",
                        "authorDept": "CSE - AI & ML",
                        "team": "FOR",
                        "content": "Students who learn to critique and audit AI-generated code catch subtle bugs faster than students restricted to memorized textbook templates.",
                        "voterIds": ["P2"],
                        "createdAt": "29 Dec 2026, 10:35",
                    },
                    {
                        "id": 4,
                        "authorId": "P4",
                        "authorName": "Meghana Nair",
                        "authorDept": "CSE - Data Science",
                        "team": "AGAINST",
                        "content": "Timed exams with AI also create fairness challenges unless every student is given equal, proctored access to identical models and tools.",
                        "voterIds": ["P2"],
                        "createdAt": "29 Dec 2026, 10:41",
                    },
                ],
            },
            {
                "id": 2,
                "title": "Should Social Media Platforms Require Real-Identity Verification?",
                "category": "Cyber Security",
                "description": "Balancing online accountability, fraud prevention, and cyberbullying reduction against user privacy, whistleblowing, and free expression.",
                "createdBy": "Ananya Reddy",
                "createdAt": "29 Dec 2026, 11:00",
                "teamMembers": {
                    "P1": "AGAINST",
                    "P2": "FOR",
                },
                "arguments": [
                    {
                        "id": 5,
                        "authorId": "P2",
                        "authorName": "Ananya Reddy",
                        "authorDept": "CSE - Cyber Security",
                        "team": "FOR",
                        "content": "Verified identities drastically reduce bot farms, phishing impersonation accounts, and coordinated financial scams targeting everyday users.",
                        "voterIds": ["P3"],
                        "createdAt": "29 Dec 2026, 11:10",
                    },
                    {
                        "id": 6,
                        "authorId": "P1",
                        "authorName": "B. Abhishek",
                        "authorDept": "CSE - Cyber Security",
                        "team": "AGAINST",
                        "content": "Storing government IDs creates a massive high-value target for data breaches and threatens privacy rights for journalists, researchers, and whistleblowers.",
                        "voterIds": ["P2", "P4"],
                        "createdAt": "29 Dec 2026, 11:18",
                    },
                ],
            },
        ],
    }


def load_state() -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if DATA_FILE.exists():
        try:
            with DATA_FILE.open("r", encoding="utf-8") as fh:
                return json.load(fh)
        except (json.JSONDecodeError, OSError):
            pass
    state = build_seed_state()
    save_state(state)
    return state


def save_state(state: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp_path = DATA_FILE.with_suffix(".tmp")
    with tmp_path.open("w", encoding="utf-8") as fh:
        json.dump(state, fh, indent=2)
    tmp_path.replace(DATA_FILE)


def add_security_log(state: dict[str, Any], event_type: str, message: str, actor: str) -> None:
    logs = state.setdefault("securityLogs", [])
    next_id = (logs[0]["id"] + 1) if logs else 1
    logs.insert(0, {
        "id": next_id,
        "type": event_type,
        "message": message,
        "actor": actor,
        "timestamp": now_label(),
    })
    del logs[40:]


def find_participant(state: dict[str, Any], participant_id: str) -> dict[str, Any] | None:
    for participant in state["participants"]:
        if participant["id"] == participant_id:
            return participant
    return None


def find_topic(state: dict[str, Any], topic_id: int) -> dict[str, Any] | None:
    for topic in state["topics"]:
        if topic["id"] == topic_id:
            return topic
    return None


def serialize_state(state: dict[str, Any]) -> dict[str, Any]:
    topics_out = []
    for topic in state["topics"]:
        for_votes = sum(len(a["voterIds"]) for a in topic["arguments"] if a["team"] == "FOR")
        against_votes = sum(len(a["voterIds"]) for a in topic["arguments"] if a["team"] == "AGAINST")
        for_members = sum(1 for t in topic["teamMembers"].values() if t == "FOR")
        against_members = sum(1 for t in topic["teamMembers"].values() if t == "AGAINST")
        leader = "TIE" if for_votes == against_votes else ("FOR" if for_votes > against_votes else "AGAINST")
        topics_out.append({
            **topic,
            "stats": {
                "forVotes": for_votes,
                "againstVotes": against_votes,
                "totalVotes": for_votes + against_votes,
                "forMembers": for_members,
                "againstMembers": against_members,
                "totalArguments": len(topic["arguments"]),
                "leader": leader,
            },
        })

    return {
        "participants": state["participants"],
        "topics": topics_out,
        "securityStats": state["securityStats"],
        "securityLogs": state["securityLogs"],
    }


class DebateHubHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console output crisp and readable
        sys.stdout.write(f"[DebateHub] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()

    def send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict[str, Any] | None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length <= 0 or length > 65536:
            return {}
        try:
            raw = self.rfile.read(length).decode("utf-8")
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/state":
            with STATE_LOCK:
                state = load_state()
                self.send_json(HTTPStatus.OK, serialize_state(state))
            return
        if path == "/api/health":
            self.send_json(HTTPStatus.OK, {"status": "ok", "service": "DebateHub"})
            return
        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        body = self.read_json_body()
        if body is None:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON payload."})
            return

        with STATE_LOCK:
            state = load_state()

            if path == "/api/register":
                self._handle_register(state, body)
            elif path == "/api/topics":
                self._handle_create_topic(state, body)
            elif path == "/api/join":
                self._handle_join_team(state, body)
            elif path == "/api/arguments":
                self._handle_post_argument(state, body)
            elif path == "/api/vote":
                self._handle_vote(state, body)
            elif path == "/api/reset":
                state = build_seed_state()
                save_state(state)
                self.send_json(HTTPStatus.OK, {
                    "message": "Demo data restored.",
                    "state": serialize_state(state),
                })
            else:
                self.send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})

    def _handle_register(self, state: dict[str, Any], body: dict[str, Any]) -> None:
        name = str(body.get("name", "")).strip()
        department = str(body.get("department", "")).strip() or "CSE - Cyber Security"
        if len(name) < 2 or len(name) > 50:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Participant name must be between 2 and 50 characters."})
            return
        if contains_abusive_language(name) or contains_abusive_language(department):
            state["securityStats"]["abusiveBlocked"] += 1
            add_security_log(state, "ABUSIVE_BLOCKED", "Registration rejected due to inappropriate text.", "Guest")
            save_state(state)
            self.send_json(HTTPStatus.UNPROCESSABLE_ENTITY, {
                "code": "ABUSIVE_LANGUAGE",
                "error": "Blocked by moderation filter: abusive language is not allowed.",
                "state": serialize_state(state),
            })
            return
        for existing in state["participants"]:
            if existing["name"].lower() == name.lower():
                self.send_json(HTTPStatus.CONFLICT, {"error": f"'{existing['name']}' is already registered ({existing['id']})."})
                return

        pid = f"P{state['nextParticipantId']}"
        state["nextParticipantId"] += 1
        participant = {"id": pid, "name": name, "department": department[:60]}
        state["participants"].append(participant)
        add_security_log(state, "PARTICIPANT", f"Registered participant {participant['name']} ({pid}).", participant["name"])
        save_state(state)
        self.send_json(HTTPStatus.CREATED, {
            "message": f"Welcome, {participant['name']}! Switched active profile to {pid}.",
            "participant": participant,
            "state": serialize_state(state),
        })

    def _handle_create_topic(self, state: dict[str, Any], body: dict[str, Any]) -> None:
        title = str(body.get("title", "")).strip()
        category = str(body.get("category", "")).strip() or "General"
        description = str(body.get("description", "")).strip()
        creator_id = str(body.get("creatorId", "")).strip()
        creator = find_participant(state, creator_id)

        if not creator:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Please select or register an active participant first."})
            return
        if len(title) < 6 or len(title) > 140:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Topic title must be between 6 and 140 characters."})
            return
        if contains_abusive_language(title) or contains_abusive_language(description) or contains_abusive_language(category):
            state["securityStats"]["abusiveBlocked"] += 1
            add_security_log(state, "ABUSIVE_BLOCKED", "Topic creation blocked by abusive language filter.", creator["name"])
            save_state(state)
            self.send_json(HTTPStatus.UNPROCESSABLE_ENTITY, {
                "code": "ABUSIVE_LANGUAGE",
                "error": "Blocked by moderation filter: abusive language is not permitted in debate topics.",
                "state": serialize_state(state),
            })
            return

        tid = state["nextTopicId"]
        state["nextTopicId"] += 1
        topic = {
            "id": tid,
            "title": title,
            "category": category[:32],
            "description": description[:360] or "Open structured debate. Join either Team FOR or Team AGAINST to contribute arguments.",
            "createdBy": creator["name"],
            "createdAt": now_label(),
            "teamMembers": {},
            "arguments": [],
        }
        state["topics"].insert(0, topic)
        add_security_log(state, "TOPIC", f"Created debate topic #{tid}: {title[:60]}", creator["name"])
        save_state(state)
        self.send_json(HTTPStatus.CREATED, {
            "message": f"Debate topic #{tid} created.",
            "topicId": tid,
            "state": serialize_state(state),
        })

    def _handle_join_team(self, state: dict[str, Any], body: dict[str, Any]) -> None:
        try:
            topic_id = int(body.get("topicId", 0))
        except (TypeError, ValueError):
            topic_id = 0
        participant_id = str(body.get("participantId", "")).strip()
        team = str(body.get("team", "")).strip().upper()

        topic = find_topic(state, topic_id)
        participant = find_participant(state, participant_id)
        if not topic or not participant:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid topic or participant."})
            return
        if team not in ("FOR", "AGAINST"):
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Team must be FOR or AGAINST."})
            return

        previous = topic["teamMembers"].get(participant_id)
        if previous == team:
            self.send_json(HTTPStatus.OK, {
                "message": f"You are already on Team {team} for this topic.",
                "state": serialize_state(state),
            })
            return

        topic["teamMembers"][participant_id] = team
        save_state(state)
        self.send_json(HTTPStatus.OK, {
            "message": f"{participant['name']} joined Team {team}.",
            "state": serialize_state(state),
        })

    def _handle_post_argument(self, state: dict[str, Any], body: dict[str, Any]) -> None:
        try:
            topic_id = int(body.get("topicId", 0))
        except (TypeError, ValueError):
            topic_id = 0
        participant_id = str(body.get("participantId", "")).strip()
        content = str(body.get("content", "")).strip()

        topic = find_topic(state, topic_id)
        participant = find_participant(state, participant_id)
        if not topic or not participant:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid topic or participant."})
            return

        team = topic["teamMembers"].get(participant_id)
        if not team:
            self.send_json(HTTPStatus.FORBIDDEN, {
                "code": "NO_TEAM",
                "error": "Please join Team FOR or Team AGAINST for this topic before posting an argument.",
            })
            return
        if len(content) < 8 or len(content) > 800:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Argument must be between 8 and 800 characters."})
            return
        if contains_abusive_language(content):
            state["securityStats"]["abusiveBlocked"] += 1
            add_security_log(
                state,
                "ABUSIVE_BLOCKED",
                f"Blocked abusive argument attempt on Topic #{topic_id}.",
                participant["name"],
            )
            save_state(state)
            self.send_json(HTTPStatus.UNPROCESSABLE_ENTITY, {
                "code": "ABUSIVE_LANGUAGE",
                "error": "Blocked by moderation filter: abusive or disrespectful language is prohibited.",
                "state": serialize_state(state),
            })
            return

        aid = state["nextArgumentId"]
        state["nextArgumentId"] += 1
        post = {
            "id": aid,
            "authorId": participant["id"],
            "authorName": participant["name"],
            "authorDept": participant["department"],
            "team": team,
            "content": content,
            "voterIds": [],
            "createdAt": now_label(),
        }
        topic["arguments"].append(post)
        save_state(state)
        self.send_json(HTTPStatus.CREATED, {
            "message": f"Argument posted to Team {team}.",
            "argumentId": aid,
            "state": serialize_state(state),
        })

    def _handle_vote(self, state: dict[str, Any], body: dict[str, Any]) -> None:
        try:
            topic_id = int(body.get("topicId", 0))
            argument_id = int(body.get("argumentId", 0))
        except (TypeError, ValueError):
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid topic or argument ID."})
            return
        voter_id = str(body.get("voterId", "")).strip()

        topic = find_topic(state, topic_id)
        voter = find_participant(state, voter_id)
        if not topic or not voter:
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid topic or participant."})
            return

        target = next((a for a in topic["arguments"] if a["id"] == argument_id), None)
        if not target:
            self.send_json(HTTPStatus.NOT_FOUND, {"error": "Argument not found."})
            return

        if target["authorId"] == voter_id:
            state["securityStats"]["selfVoteBlocked"] += 1
            add_security_log(
                state,
                "SELF_VOTE_BLOCKED",
                f"Prevented self-vote on Argument #{argument_id}.",
                voter["name"],
            )
            save_state(state)
            self.send_json(HTTPStatus.FORBIDDEN, {
                "code": "SELF_VOTE",
                "error": "Self-voting blocked: participants cannot vote for their own argument.",
                "state": serialize_state(state),
            })
            return

        if voter_id in target["voterIds"]:
            state["securityStats"]["duplicateVoteBlocked"] += 1
            add_security_log(
                state,
                "DUPLICATE_VOTE_BLOCKED",
                f"Prevented duplicate vote on Argument #{argument_id}.",
                voter["name"],
            )
            save_state(state)
            self.send_json(HTTPStatus.CONFLICT, {
                "code": "DUPLICATE_VOTE",
                "error": "Duplicate voting blocked: you have already voted on this argument.",
                "state": serialize_state(state),
            })
            return

        target["voterIds"].append(voter_id)
        save_state(state)
        self.send_json(HTTPStatus.OK, {
            "message": f"Vote recorded for {target['authorName']}'s argument.",
            "votes": len(target["voterIds"]),
            "state": serialize_state(state),
        })


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not WEB_DIR.exists():
        print(f"ERROR: Web directory not found at {WEB_DIR}", file=sys.stderr)
        sys.exit(1)

    server = ThreadingHTTPServer((HOST, PORT), DebateHubHandler)
    print("==========================================================")
    print("  DEBATE HUB - Localhost Web Interface")
    print(f"  Running at: http://localhost:{PORT}")
    print("  Press Ctrl+C to stop the server.")
    print("==========================================================")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Debate Hub server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
