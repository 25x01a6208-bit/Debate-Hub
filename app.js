(() => {
  "use strict";

  const state = {
    data: null,
    activeParticipantId: localStorage.getItem("debatehub_participant") || "",
    activeTopicId: null,
    activeTab: "split",
    searchQuery: "",
  };

  const els = {
    connectionPill: document.getElementById("connectionPill"),
    activeParticipantSelect: document.getElementById("activeParticipantSelect"),
    openRegisterBtn: document.getElementById("openRegisterBtn"),
    openTopicBtn: document.getElementById("openTopicBtn"),
    openLogsBtn: document.getElementById("openLogsBtn"),
    resetDemoBtn: document.getElementById("resetDemoBtn"),
    topicSearchInput: document.getElementById("topicSearchInput"),
    topicList: document.getElementById("topicList"),
    statAbusive: document.getElementById("statAbusive"),
    statSelfVote: document.getElementById("statSelfVote"),
    statDuplicateVote: document.getElementById("statDuplicateVote"),
    emptyState: document.getElementById("emptyState"),
    topicView: document.getElementById("topicView"),
    topicCategory: document.getElementById("topicCategory"),
    topicMeta: document.getElementById("topicMeta"),
    topicTitle: document.getElementById("topicTitle"),
    topicDescription: document.getElementById("topicDescription"),
    currentTeamBadge: document.getElementById("currentTeamBadge"),
    joinForBtn: document.getElementById("joinForBtn"),
    joinAgainstBtn: document.getElementById("joinAgainstBtn"),
    forMemberCount: document.getElementById("forMemberCount"),
    againstMemberCount: document.getElementById("againstMemberCount"),
    resultsSubtitle: document.getElementById("resultsSubtitle"),
    leaderBadge: document.getElementById("leaderBadge"),
    voteBarFor: document.getElementById("voteBarFor"),
    voteBarAgainst: document.getElementById("voteBarAgainst"),
    forVotesText: document.getElementById("forVotesText"),
    forPctText: document.getElementById("forPctText"),
    againstVotesText: document.getElementById("againstVotesText"),
    againstPctText: document.getElementById("againstPctText"),
    argumentForm: document.getElementById("argumentForm"),
    argumentInput: document.getElementById("argumentInput"),
    composerAlert: document.getElementById("composerAlert"),
    charCounter: document.getElementById("charCounter"),
    postArgumentBtn: document.getElementById("postArgumentBtn"),
    argTotalLabel: document.getElementById("argTotalLabel"),
    discussionContainer: document.getElementById("discussionContainer"),
    registerForm: document.getElementById("registerForm"),
    regName: document.getElementById("regName"),
    regDept: document.getElementById("regDept"),
    topicForm: document.getElementById("topicForm"),
    newTopicTitle: document.getElementById("newTopicTitle"),
    newTopicCategory: document.getElementById("newTopicCategory"),
    newTopicDesc: document.getElementById("newTopicDesc"),
    logsList: document.getElementById("logsList"),
    toastRegion: document.getElementById("toastRegion"),
  };

  function initials(name) {
    return String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function showToast(message, kind = "success") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = message;
    els.toastRegion.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  function setOnline(online) {
    els.connectionPill.classList.toggle("offline", !online);
    els.connectionPill.lastElementChild.textContent = online ? "localhost" : "offline";
  }

  async function api(path, options = {}) {
    try {
      const response = await fetch(path, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      const payload = await response.json();
      setOnline(true);
      if (payload.state) {
        state.data = payload.state;
      }
      return { ok: response.ok, status: response.status, data: payload };
    } catch (err) {
      setOnline(false);
      showToast("Could not reach the localhost server. Make sure server.py is running.", "error");
      return { ok: false, status: 0, data: { error: "Network error" } };
    }
  }

  function getActiveTopic() {
    if (!state.data || !state.data.topics.length) return null;
    const found = state.data.topics.find((t) => t.id === state.activeTopicId);
    return found || state.data.topics[0];
  }

  function ensureActiveParticipant() {
    const list = state.data?.participants || [];
    if (!list.length) {
      state.activeParticipantId = "";
      return;
    }
    if (!list.some((p) => p.id === state.activeParticipantId)) {
      state.activeParticipantId = list[0].id;
      localStorage.setItem("debatehub_participant", state.activeParticipantId);
    }
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.hidden = false;
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  function render() {
    if (!state.data) return;
    ensureActiveParticipant();
    renderParticipants();
    renderSecurityStats();
    renderTopicList();
    renderActiveTopic();
  }

  function renderParticipants() {
    const select = els.activeParticipantSelect;
    select.innerHTML = "";
    for (const p of state.data.participants) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.name} (${p.id})`;
      if (p.id === state.activeParticipantId) opt.selected = true;
      select.appendChild(opt);
    }
  }

  function renderSecurityStats() {
    const s = state.data.securityStats || {};
    els.statAbusive.textContent = String(s.abusiveBlocked ?? 0);
    els.statSelfVote.textContent = String(s.selfVoteBlocked ?? 0);
    els.statDuplicateVote.textContent = String(s.duplicateVoteBlocked ?? 0);
  }

  function renderTopicList() {
    const query = state.searchQuery.trim().toLowerCase();
    const filtered = state.data.topics.filter(
      (t) =>
        !query ||
        t.title.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query)
    );

    const active = getActiveTopic();
    if (active) state.activeTopicId = active.id;

    els.topicList.innerHTML = "";
    if (!filtered.length) {
      const msg = document.createElement("div");
      msg.className = "empty-column";
      msg.textContent = "No matching debate topics.";
      els.topicList.appendChild(msg);
      return;
    }

    for (const topic of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `topic-item${active && topic.id === active.id ? " active" : ""}`;
      btn.addEventListener("click", () => {
        state.activeTopicId = topic.id;
        els.composerAlert.hidden = true;
        renderTopicList();
        renderActiveTopic();
      });

      const cat = document.createElement("span");
      cat.className = "topic-item-cat";
      cat.textContent = topic.category;

      const title = document.createElement("p");
      title.className = "topic-item-title";
      title.textContent = topic.title;

      const totalVotes = topic.stats.totalVotes;
      const forPct = totalVotes ? Math.round((topic.stats.forVotes / totalVotes) * 100) : 50;
      const againstPct = totalVotes ? 100 - forPct : 50;

      const bar = document.createElement("div");
      bar.className = "mini-bar";
      const barFor = document.createElement("div");
      barFor.className = "mini-bar-for";
      barFor.style.width = `${forPct}%`;
      const barAgainst = document.createElement("div");
      barAgainst.className = "mini-bar-against";
      barAgainst.style.width = `${againstPct}%`;
      bar.append(barFor, barAgainst);

      const meta = document.createElement("div");
      meta.className = "topic-item-meta";
      const left = document.createElement("span");
      left.textContent = `${topic.stats.totalArguments} args`;
      const right = document.createElement("span");
      right.textContent = `${totalVotes} votes`;
      meta.append(left, right);

      btn.append(cat, title, bar, meta);
      els.topicList.appendChild(btn);
    }
  }

  function renderActiveTopic() {
    const topic = getActiveTopic();
    if (!topic) {
      els.emptyState.hidden = false;
      els.topicView.hidden = true;
      return;
    }
    els.emptyState.hidden = true;
    els.topicView.hidden = false;

    els.topicCategory.textContent = topic.category;
    els.topicMeta.textContent = `Topic #${topic.id} · Created by ${topic.createdBy} · ${topic.createdAt}`;
    els.topicTitle.textContent = topic.title;
    els.topicDescription.textContent = topic.description;

    const myTeam = topic.teamMembers[state.activeParticipantId] || null;
    els.currentTeamBadge.className = `stance-badge ${myTeam ? myTeam.toLowerCase() : "none"}`;
    els.currentTeamBadge.textContent = myTeam ? `Team ${myTeam}` : "Not joined yet";

    els.joinForBtn.classList.toggle("selected", myTeam === "FOR");
    els.joinAgainstBtn.classList.toggle("selected", myTeam === "AGAINST");
    els.forMemberCount.textContent = String(topic.stats.forMembers);
    els.againstMemberCount.textContent = String(topic.stats.againstMembers);

    const { forVotes, againstVotes, totalVotes, leader, totalArguments } = topic.stats;
    const forPct = totalVotes ? Math.round((forVotes / totalVotes) * 100) : 50;
    const againstPct = totalVotes ? 100 - forPct : 50;

    els.voteBarFor.style.width = `${forPct}%`;
    els.voteBarAgainst.style.width = `${againstPct}%`;
    els.forVotesText.textContent = `${forVotes} vote${forVotes === 1 ? "" : "s"}`;
    els.forPctText.textContent = `${forPct}%`;
    els.againstVotesText.textContent = `${againstVotes} vote${againstVotes === 1 ? "" : "s"}`;
    els.againstPctText.textContent = `${againstPct}%`;
    els.resultsSubtitle.textContent = `${totalVotes} total votes across ${totalArguments} arguments · ${topic.stats.forMembers + topic.stats.againstMembers} participants joined`;

    els.leaderBadge.className = `leader-badge ${leader === "FOR" ? "for" : leader === "AGAINST" ? "against" : ""}`;
    els.leaderBadge.textContent =
      leader === "TIE" ? "TIE" : leader === "FOR" ? "FOR LEADING" : "AGAINST LEADING";

    els.postArgumentBtn.textContent = myTeam ? `Post to Team ${myTeam}` : "Join Team to Post";
    els.argTotalLabel.textContent = `${totalArguments} argument${totalArguments === 1 ? "" : "s"}`;

    renderDiscussion(topic);
  }

  function createArgumentCard(topic, arg) {
    const teamClass = arg.team.toLowerCase();
    const isOwn = arg.authorId === state.activeParticipantId;
    const hasVoted = arg.voterIds.includes(state.activeParticipantId);

    const card = document.createElement("article");
    card.className = `arg-card ${teamClass}`;

    const head = document.createElement("div");
    head.className = "arg-head";

    const author = document.createElement("div");
    author.className = "arg-author";

    const avatar = document.createElement("div");
    avatar.className = `avatar ${teamClass}`;
    avatar.textContent = initials(arg.authorName);

    const authorText = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.className = "arg-author-name";
    nameEl.textContent = isOwn ? `${arg.authorName} (You)` : arg.authorName;
    const deptEl = document.createElement("div");
    deptEl.className = "arg-author-dept";
    deptEl.textContent = arg.authorDept || "Participant";
    authorText.append(nameEl, deptEl);

    author.append(avatar, authorText);

    const badge = document.createElement("span");
    badge.className = `stance-badge ${teamClass}`;
    badge.textContent = arg.team;

    head.append(author, badge);

    const body = document.createElement("p");
    body.className = "arg-body";
    body.textContent = arg.content;

    const foot = document.createElement("div");
    foot.className = "arg-foot";

    const time = document.createElement("span");
    time.textContent = `#${arg.id} · ${arg.createdAt}`;

    const voteBtn = document.createElement("button");
    voteBtn.type = "button";
    voteBtn.className = `vote-btn${isOwn ? " own" : hasVoted ? " voted" : ""}`;
    voteBtn.title = isOwn
      ? "Click to test self-voting prevention policy"
      : hasVoted
        ? "Click to test duplicate-voting prevention policy"
        : "Upvote this argument";

    const voteLabel = isOwn
      ? `Your post · ${arg.voterIds.length}`
      : hasVoted
        ? `Voted ✓ · ${arg.voterIds.length}`
        : `▲ Vote · ${arg.voterIds.length}`;
    voteBtn.textContent = voteLabel;
    voteBtn.addEventListener("click", () => handleVote(topic.id, arg.id));

    foot.append(time, voteBtn);
    card.append(head, body, foot);
    return card;
  }

  function renderColumn(topic, args, label, teamKey) {
    const col = document.createElement("div");
    const header = document.createElement("div");
    header.className = `team-column-header ${teamKey}`;
    const title = document.createElement("span");
    title.textContent = label;
    const votes = args.reduce((sum, a) => sum + a.voterIds.length, 0);
    const count = document.createElement("span");
    count.textContent = `${args.length} args · ${votes} votes`;
    header.append(title, count);

    const list = document.createElement("div");
    list.className = "arg-list";
    if (!args.length) {
      const empty = document.createElement("div");
      empty.className = "empty-column";
      empty.textContent = `No ${teamKey.toUpperCase()} arguments posted yet.`;
      list.appendChild(empty);
    } else {
      const sorted = [...args].sort((a, b) => b.voterIds.length - a.voterIds.length);
      for (const arg of sorted) {
        list.appendChild(createArgumentCard(topic, arg));
      }
    }

    col.append(header, list);
    return col;
  }

  function renderDiscussion(topic) {
    const container = els.discussionContainer;
    container.innerHTML = "";
    const forArgs = topic.arguments.filter((a) => a.team === "FOR");
    const againstArgs = topic.arguments.filter((a) => a.team === "AGAINST");

    if (state.activeTab === "split") {
      const grid = document.createElement("div");
      grid.className = "split-grid";
      grid.append(
        renderColumn(topic, forArgs, "Team FOR", "for"),
        renderColumn(topic, againstArgs, "Team AGAINST", "against")
      );
      container.appendChild(grid);
      return;
    }

    if (state.activeTab === "for") {
      container.appendChild(renderColumn(topic, forArgs, "Team FOR Arguments", "for"));
      return;
    }

    if (state.activeTab === "against") {
      container.appendChild(renderColumn(topic, againstArgs, "Team AGAINST Arguments", "against"));
      return;
    }

    if (state.activeTab === "all") {
      const list = document.createElement("div");
      list.className = "arg-list";
      if (!topic.arguments.length) {
        const empty = document.createElement("div");
        empty.className = "empty-column";
        empty.textContent = "No arguments posted yet. Join a team and start the debate!";
        list.appendChild(empty);
      } else {
        const sorted = [...topic.arguments].sort((a, b) => b.voterIds.length - a.voterIds.length);
        for (const arg of sorted) {
          list.appendChild(createArgumentCard(topic, arg));
        }
      }
      container.appendChild(list);
      return;
    }

    // Results summary view
    const card = document.createElement("article");
    card.className = "card";
    const heading = document.createElement("h3");
    heading.style.marginTop = "0";
    heading.textContent = "Ranked Argument Leaderboard";
    card.appendChild(heading);

    if (!topic.arguments.length) {
      const empty = document.createElement("div");
      empty.className = "empty-column";
      empty.textContent = "No arguments to rank yet.";
      card.appendChild(empty);
      container.appendChild(card);
      return;
    }

    const table = document.createElement("table");
    table.className = "summary-table";
    table.innerHTML =
      "<thead><tr><th>Rank</th><th>Team</th><th>Participant</th><th>Argument</th><th>Votes</th></tr></thead>";
    const tbody = document.createElement("tbody");
    const ranked = [...topic.arguments].sort((a, b) => b.voterIds.length - a.voterIds.length);
    ranked.forEach((arg, idx) => {
      const tr = document.createElement("tr");
      const tdRank = document.createElement("td");
      tdRank.textContent = `#${idx + 1}`;
      const tdTeam = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = `stance-badge ${arg.team.toLowerCase()}`;
      pill.textContent = arg.team;
      tdTeam.appendChild(pill);
      const tdAuthor = document.createElement("td");
      tdAuthor.textContent = arg.authorName;
      const tdContent = document.createElement("td");
      tdContent.textContent = arg.content;
      const tdVotes = document.createElement("td");
      tdVotes.style.fontWeight = "700";
      tdVotes.textContent = String(arg.voterIds.length);
      tr.append(tdRank, tdTeam, tdAuthor, tdContent, tdVotes);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    card.appendChild(table);
    container.appendChild(card);
  }

  function renderLogsModal() {
    els.logsList.innerHTML = "";
    const logs = state.data?.securityLogs || [];
    if (!logs.length) {
      const empty = document.createElement("div");
      empty.className = "empty-column";
      empty.textContent = "No security events recorded yet.";
      els.logsList.appendChild(empty);
      return;
    }
    for (const log of logs) {
      const item = document.createElement("div");
      item.className = "log-item";

      const head = document.createElement("div");
      head.className = "log-item-head";

      const type = document.createElement("span");
      type.className = `log-type ${log.type}`;
      type.textContent = log.type;

      const time = document.createElement("span");
      time.className = "log-time";
      time.textContent = `${log.actor} · ${log.timestamp}`;

      head.append(type, time);

      const msg = document.createElement("div");
      msg.textContent = log.message;

      item.append(head, msg);
      els.logsList.appendChild(item);
    }
  }

  async function handleJoinTeam(team) {
    const topic = getActiveTopic();
    if (!topic) return;
    const res = await api("/api/join", {
      method: "POST",
      body: JSON.stringify({
        topicId: topic.id,
        participantId: state.activeParticipantId,
        team,
      }),
    });
    if (res.ok) {
      showToast(res.data.message, "success");
      els.composerAlert.hidden = true;
      render();
    } else {
      showToast(res.data.error || "Could not join team.", "error");
    }
  }

  async function handleVote(topicId, argumentId) {
    const res = await api("/api/vote", {
      method: "POST",
      body: JSON.stringify({
        topicId,
        argumentId,
        voterId: state.activeParticipantId,
      }),
    });
    if (res.ok) {
      showToast(res.data.message, "success");
    } else if (res.data.code === "SELF_VOTE" || res.data.code === "DUPLICATE_VOTE") {
      showToast(res.data.error, "warning");
    } else {
      showToast(res.data.error || "Vote rejected.", "error");
    }
    render();
  }

  // Event Bindings
  els.activeParticipantSelect.addEventListener("change", (e) => {
    state.activeParticipantId = e.target.value;
    localStorage.setItem("debatehub_participant", state.activeParticipantId);
    els.composerAlert.hidden = true;
    renderActiveTopic();
    const p = state.data.participants.find((x) => x.id === state.activeParticipantId);
    if (p) showToast(`Switched active participant to ${p.name}.`, "success");
  });

  els.topicSearchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderTopicList();
  });

  els.joinForBtn.addEventListener("click", () => handleJoinTeam("FOR"));
  els.joinAgainstBtn.addEventListener("click", () => handleJoinTeam("AGAINST"));

  els.argumentInput.addEventListener("input", () => {
    els.charCounter.textContent = `${els.argumentInput.value.length} / 800`;
    if (!els.composerAlert.hidden) els.composerAlert.hidden = true;
  });

  els.argumentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const topic = getActiveTopic();
    if (!topic) return;
    const content = els.argumentInput.value.trim();
    if (!content) {
      els.composerAlert.textContent = "Please write an argument before posting.";
      els.composerAlert.hidden = false;
      return;
    }

    const res = await api("/api/arguments", {
      method: "POST",
      body: JSON.stringify({
        topicId: topic.id,
        participantId: state.activeParticipantId,
        content,
      }),
    });

    if (res.ok) {
      els.argumentInput.value = "";
      els.charCounter.textContent = "0 / 800";
      els.composerAlert.hidden = true;
      showToast(res.data.message, "success");
      render();
    } else {
      els.composerAlert.textContent = res.data.error || "Could not post argument.";
      els.composerAlert.hidden = false;
      showToast(res.data.error || "Submission blocked.", res.data.code === "ABUSIVE_LANGUAGE" ? "error" : "warning");
      renderSecurityStats();
    }
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      state.activeTab = tab.dataset.tab;
      const topic = getActiveTopic();
      if (topic) renderDiscussion(topic);
    });
  });

  els.openRegisterBtn.addEventListener("click", () => openModal("registerModal"));
  els.openTopicBtn.addEventListener("click", () => openModal("topicModal"));
  els.openLogsBtn.addEventListener("click", () => {
    renderLogsModal();
    openModal("logsModal");
  });

  els.resetDemoBtn.addEventListener("click", async () => {
    const res = await api("/api/reset", { method: "POST", body: JSON.stringify({}) });
    if (res.ok) {
      state.activeTopicId = null;
      showToast("Demo data restored.", "success");
      render();
    }
  });

  els.registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await api("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: els.regName.value.trim(),
        department: els.regDept.value.trim(),
      }),
    });
    if (res.ok) {
      state.activeParticipantId = res.data.participant.id;
      localStorage.setItem("debatehub_participant", state.activeParticipantId);
      els.regName.value = "";
      closeModal("registerModal");
      showToast(res.data.message, "success");
      render();
    } else {
      showToast(res.data.error || "Registration failed.", "error");
      renderSecurityStats();
    }
  });

  els.topicForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await api("/api/topics", {
      method: "POST",
      body: JSON.stringify({
        title: els.newTopicTitle.value.trim(),
        category: els.newTopicCategory.value,
        description: els.newTopicDesc.value.trim(),
        creatorId: state.activeParticipantId,
      }),
    });
    if (res.ok) {
      state.activeTopicId = res.data.topicId;
      els.newTopicTitle.value = "";
      els.newTopicDesc.value = "";
      closeModal("topicModal");
      showToast(res.data.message, "success");
      render();
    } else {
      showToast(res.data.error || "Could not create topic.", "error");
      renderSecurityStats();
    }
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.hidden = true;
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop").forEach((m) => {
        m.hidden = true;
      });
    }
  });

  // Initial load
  api("/api/state").then((res) => {
    if (res.ok) {
      render();
    }
  });
})();
