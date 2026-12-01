(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Nav ---------- */
  const nav = $("#nav");
  const toggle = $("#navToggle");
  const links = $("#navLinks");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 10);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    links.classList.toggle("open", !open);
  });
  $$("a", links).forEach((a) =>
    a.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      links.classList.remove("open");
    })
  );

  const sectionIds = ["work", "lifecycle", "experience", "skills", "contact"];
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        $$(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sectionIds.forEach((id) => { const el = document.getElementById(id); if (el) navObserver.observe(el); });

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          revealObserver.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((el, i) => {
    if (el.closest(".hero")) el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
    revealObserver.observe(el);
  });

  /* ---------- Card spotlight ---------- */
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------- Headline rotator ---------- */
  const phrases = ["ship to production.", "reason over your data.", "stay grounded and safe.", "scale on Kubernetes.", "keep humans in the loop."];
  const rot = $("#rotator");
  const reserveRotatorHeight = () => {
    const current = rot.textContent;
    rot.style.minHeight = "0px";
    let max = 0;
    phrases.forEach((p) => { rot.textContent = p; max = Math.max(max, rot.offsetHeight); });
    rot.textContent = current;
    rot.style.minHeight = `${max}px`;
  };
  reserveRotatorHeight();
  document.fonts?.ready.then(reserveRotatorHeight);
  window.addEventListener("resize", reserveRotatorHeight);
  if (!reduceMotion) {
    let pi = 0;
    setInterval(() => {
      pi = (pi + 1) % phrases.length;
      rot.classList.remove("swap");
      void rot.offsetWidth;
      rot.textContent = phrases[pi];
      rot.classList.add("swap");
    }, 3200);
  }

  /* ---------- Stats counter ---------- */
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countObserver.unobserve(e.target);
        const el = e.target;
        const target = +el.dataset.count;
        const suffix = el.dataset.suffix || "";
        if (reduceMotion) { el.textContent = target + suffix; return; }
        const start = performance.now();
        const dur = 1400;
        const tick = (t) => {
          const p = Math.min((t - start) / dur, 1);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.6 }
  );
  $$("[data-count]").forEach((el) => countObserver.observe(el));

  /* ---------- Terminal agent trace ---------- */
  const term = $("#terminal");
  const script = [
    [["c-prompt", "$ "], ["c-cmd", "agent run supplier-onboarding --hitl"]],
    [["c-dim", "  loading graph: extract → validate → enrich → offer"]],
    [["c-key", "▸ plan     "], ["", "4 steps · budget 6 tool calls"]],
    [["c-key", "▸ tool     "], ["", "doc_extract(spec_sheet.pdf)      "], ["c-ok", "✓"]],
    [["c-key", "▸ retrieve "], ["", "hybrid(bm25 + ann) k=8 → rerank  "], ["c-ok", "✓"]],
    [["c-key", "▸ tool     "], ["", "inventory_api.lookup(sku)        "], ["c-ok", "✓"]],
    [["c-key", "▸ validate "], ["", "schema=Offer · business rules    "], ["c-ok", "pass"]],
    [["c-key", "▸ guard    "], ["", "pii · prompt-injection scan      "], ["c-ok", "clean"]],
    [["c-key", "▸ hitl     "], ["", "awaiting procurement approval…   "], ["c-warn", "⏸"]],
    [["c-key", "▸ approve  "], ["", "approved by buyer                "], ["c-ok", "✓"]],
    [["c-ok", "✔ "], ["c-cmd", "offer drafted"], ["c-dim", " · trace → langfuse · audit logged"]],
  ];

  const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const renderLine = (segs) => segs.map(([cls, txt]) => (cls ? `<span class="${cls}">${escapeHtml(txt)}</span>` : escapeHtml(txt))).join("");

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function runTerminal() {
    if (reduceMotion) {
      term.innerHTML = script.map(renderLine).join("\n");
      return;
    }
    while (true) {
      let done = "";
      for (let li = 0; li < script.length; li++) {
        const segs = script[li];
        const isCmd = li === 0;
        if (isCmd) {
          let typed = "";
          const full = segs[1][1];
          for (const ch of full) {
            typed += ch;
            term.innerHTML = done + renderLine([segs[0], ["c-cmd", typed]]) + '<span class="cursor"></span>';
            await sleep(32 + Math.random() * 40);
          }
          await sleep(350);
        } else {
          term.innerHTML = done + '<span class="c-dim">…</span>';
          await sleep(segs[0][1].includes("hitl") ? 1100 : 260 + Math.random() * 320);
        }
        done += renderLine(segs) + "\n";
        term.innerHTML = done + '<span class="cursor"></span>';
      }
      await sleep(4200);
    }
  }
  const termObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { termObserver.disconnect(); runTerminal(); }
  });
  termObserver.observe(term);

  /* ---------- Lifecycle ---------- */
  const stages = [
    {
      name: "Data & Ingestion",
      title: "Fresh data in, stale embeddings out",
      body: "Retrieval is only as good as the data behind it. I build streaming and batch pipelines that keep features and embeddings in sync with the systems of record.",
      how: ["<b>Kafka</b> event streams for product and declaration updates", "<b>Airflow</b> DAGs for scheduled re-indexing and ETL", "Feature engineering with <b>Pandas</b> and <b>NumPy</b>", "<b>Redis</b> real-time feature stores for risk scoring"],
      where: ["Walmart: product updates keep procurement embeddings current", "Meta: behavioral risk features served in real time", "IBM: customs declarations streamed to SageMaker batch inference"],
    },
    {
      name: "Retrieval (RAG)",
      title: "Hybrid search that finds the right context",
      body: "Pure vector search misses exact identifiers like SKUs, tariff codes and supplier names. I combine lexical and semantic retrieval, then re-rank, and measure the quality instead of guessing.",
      how: ["<b>BM25 + ANN</b> hybrid retrieval with semantic re-ranking", "<b>Pinecone</b>, <b>Weaviate</b>, <b>pgvector</b>, <b>FAISS</b>, <b>Elasticsearch</b>", "Grounding and citation to source records to reduce hallucination", "<b>RAGAS</b>, Recall@K, MRR and nDCG for retrieval evaluation"],
      where: ["Walmart: GPT-4o hybrid RAG over procurement records and inventory APIs", "Meta: multilingual RAG with LlamaIndex and Sentence Transformers", "IBM: FAISS semantic commodity-code lookup"],
    },
    {
      name: "Models & Fine-tuning",
      title: "The right model for the job, not the biggest one",
      body: "Sometimes that's a fine-tuned 7B or 8B LLM, sometimes it's BERT or XGBoost. I pick based on accuracy, latency and cost, then fine-tune efficiently.",
      how: ["<b>QLoRA / LoRA</b> fine-tuning of Llama 3 and Mistral 7B", "<b>BERT</b>, <b>DistilBERT</b>, NER and Computer Vision in <b>PyTorch</b>", "<b>XGBoost</b> regression for price forecasting", "Mixed-precision (FP16) GPU training"],
      where: ["Walmart: Llama 3 QLoRA plus XGBoost seafood price forecasts", "Meta: BERT and CV moderation classifiers, Mistral LoRA", "IBM: DistilBERT multi-label document classifiers"],
    },
    {
      name: "Agents & Orchestration",
      title: "Agents with state, tools and a human in the loop",
      body: "Production agents need explicit state, bounded tool use, validated outputs and approval checkpoints. I design agent harnesses that are reliable and traceable.",
      how: ["<b>LangGraph</b> state machines and <b>CrewAI</b> multi-agent crews", "<b>MCP</b> tool servers, context engineering, memory", "Structured <b>JSON output validation</b> with retries", "<b>Human-in-the-loop</b> approval checkpoints"],
      where: ["Walmart: multi-agent supplier onboarding and conversation harnesses", "Meta: specialized text, image and policy-verdict agents", "Walmart: Bedrock (Claude) provider fallback for resilience"],
    },
    {
      name: "Serving & Deployment",
      title: "Fast, streaming and zero-downtime",
      body: "I serve LLMs efficiently on Kubernetes and release changes without interrupting users, with automated CI/CD from training through to traffic.",
      how: ["<b>vLLM</b> inference on <b>EKS</b> and <b>AKS</b> with GPU auto-scaling", "Async <b>FastAPI</b> with response streaming, JWT and rate limiting", "<b>Blue-green</b> and <b>canary</b> releases via Helm", "<b>Jenkins</b>, <b>GitHub Actions</b>, <b>Azure DevOps</b> CI/CD"],
      where: ["Walmart: vLLM on EKS streaming to React dashboards", "Meta: vLLM on AKS with A100 auto-scaling", "IBM: blue-green classifier releases on SageMaker"],
    },
    {
      name: "Evaluation & Observability",
      title: "If it isn't measured, it isn't in production",
      body: "I instrument everything: model quality, retrieval quality, drift, latency and cost, so regressions get caught before users notice them.",
      how: ["<b>MLflow</b> experiment tracking, registry and <b>A/B testing</b>", "<b>Evidently AI</b> drift detection that triggers retraining", "<b>Langfuse</b> and <b>OpenTelemetry</b> tracing for prompts and agents", "<b>Prometheus</b> and <b>Grafana</b> for latency and utilization"],
      where: ["Walmart: drift-triggered SageMaker retraining", "Meta: precision, recall and F1 with moderator feedback loops", "Meta: end-to-end request tracing with Azure Monitor"],
    },
    {
      name: "Security & Governance",
      title: "Responsible AI that enterprises can sign off on",
      body: "Enterprise AI has to be secure, auditable and compliant. I build guardrails and identity controls in from day one instead of adding them later.",
      how: ["<b>Prompt-injection</b> and data-leakage guardrails", "Audit logging and AI governance controls", "<b>Entra ID</b>, <b>OAuth 2.0 OBO</b>, <b>RBAC</b>, JWT", "<b>Azure Key Vault</b> and Managed Identity for secrets"],
      where: ["Walmart: delegated Graph and Outlook access via Entra ID OBO", "Meta: guardrails against prompt injection and data leakage", "Deloitte: Spring Security RBAC for patient data"],
    },
  ];

  const lcSteps = $("#lcSteps");
  const lcPanel = $("#lcPanel");
  stages.forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "lc-step";
    b.type = "button";
    b.setAttribute("role", "tab");
    b.id = `lc-tab-${i}`;
    b.setAttribute("aria-controls", "lcPanel");
    b.innerHTML = `<span class="num">${String(i + 1).padStart(2, "0")}</span>${s.name}`;
    b.addEventListener("click", () => selectStage(i, true));
    lcSteps.appendChild(b);
  });
  lcSteps.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const cur = stages.findIndex((_, i) => $(`#lc-tab-${i}`).getAttribute("aria-selected") === "true");
    const next = (cur + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + stages.length) % stages.length;
    selectStage(next, true);
    $(`#lc-tab-${next}`).focus();
  });

  let autoTimer = null;
  function selectStage(i, user = false) {
    const s = stages[i];
    $$(".lc-step", lcSteps).forEach((b, j) => {
      b.setAttribute("aria-selected", String(i === j));
      b.tabIndex = i === j ? 0 : -1;
    });
    lcPanel.setAttribute("aria-labelledby", `lc-tab-${i}`);
    lcPanel.innerHTML = `
      <span class="lc-kicker">Stage ${String(i + 1).padStart(2, "0")} / ${String(stages.length).padStart(2, "0")}</span>
      <h3>${s.title}</h3>
      <p>${s.body}</p>
      <div class="lc-cols">
        <div><h4>How I do it</h4><ul>${s.how.map((x) => `<li>${x}</li>`).join("")}</ul></div>
        <div><h4>Where I've done it</h4><ul>${s.where.map((x) => `<li>${x}</li>`).join("")}</ul></div>
      </div>`;
    lcPanel.classList.remove("anim");
    void lcPanel.offsetWidth;
    lcPanel.classList.add("anim");
    if (user && autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }
  selectStage(0);
  if (!reduceMotion) {
    let auto = 0;
    const lcObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && autoTimer === null && auto !== -1) {
        autoTimer = setInterval(() => { auto = (auto + 1) % stages.length; selectStage(auto); }, 5500);
      } else if (!entries[0].isIntersecting && autoTimer) {
        clearInterval(autoTimer); autoTimer = null;
      }
    }, { threshold: 0.4 });
    lcObserver.observe(lcPanel);
    lcSteps.addEventListener("click", () => { auto = -1; lcObserver.disconnect(); }, { once: true });
  }

  /* ---------- Skills ---------- */
  const skills = {
    "Generative & Agentic AI": {
      core: ["OpenAI API", "GPT-4o", "Llama 3", "Mistral", "LangChain", "LangGraph", "CrewAI", "LlamaIndex", "MCP", "AI agent harnesses", "Agent orchestration", "Context engineering", "Agent memory & state", "Human-in-the-loop", "Prompt engineering", "LoRA / QLoRA", "AWS Bedrock"],
      fam: ["A2A Protocol", "FastMCP", "Google ADK", "Claude Agent SDK", "Ollama"],
    },
    "AI/ML & Deep Learning": {
      core: ["PyTorch", "Hugging Face Transformers", "BERT", "DistilBERT", "spaCy", "NLP", "Computer Vision", "Multimodal AI", "scikit-learn", "XGBoost", "Pandas", "NumPy", "Anomaly detection", "Feature engineering"],
      fam: ["Explainable AI (XAI)"],
    },
    "RAG & Data": {
      core: ["RAG", "Embeddings", "Semantic search", "Hybrid search", "Re-ranking", "Pinecone", "Weaviate", "ChromaDB", "pgvector", "FAISS", "PostgreSQL", "MongoDB", "Redis", "Elasticsearch", "Kafka", "Airflow", "ETL"],
      fam: ["Knowledge Graphs", "Recall@K / MRR / nDCG", "Databricks", "Snowflake", "PySpark"],
    },
    "MLOps & LLMOps": {
      core: ["MLflow", "Kubeflow", "SageMaker Pipelines", "Azure ML", "Model registry", "A/B testing", "Canary & blue-green", "vLLM", "Model serving", "Langfuse", "RAGAS", "Evidently AI", "OpenTelemetry", "Prometheus", "Grafana"],
      fam: ["LangSmith", "LLM-as-a-Judge", "Agent benchmarking", "Quantization", "NVIDIA Triton"],
    },
    "Security & Governance": {
      core: ["AI guardrails", "Prompt-injection defense", "Responsible AI", "AI governance", "Audit logging", "Data privacy", "OAuth 2.0 / OBO", "JWT", "RBAC", "Microsoft Entra ID", "Azure Key Vault"],
      fam: [],
    },
    "Cloud & DevOps": {
      core: ["AWS SageMaker", "Bedrock", "EKS", "S3", "Lambda", "Aurora", "Azure OpenAI", "AKS", "Azure DevOps", "GCP", "Docker", "Kubernetes", "Helm", "Jenkins", "GitHub Actions", "Bicep", "Linux"],
      fam: ["Terraform", "GitOps", "Azure AI Foundry", "Azure AI Search", "Vertex AI"],
    },
    "Engineering": {
      core: ["Python", "FastAPI", "Java", "Spring Boot", "TypeScript", "JavaScript", "SQL", "REST", "GraphQL", "Node.js", "React", "Angular", "Pytest", "JUnit", "Git", "Claude Code CLI", "Cursor", "GitHub Copilot", "OpenAI Codex"],
      fam: [],
    },
  };

  const tabs = $("#skillTabs");
  const grid = $("#skillGrid");
  const cats = Object.keys(skills);
  cats.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "skill-tab";
    b.type = "button";
    b.setAttribute("role", "tab");
    b.textContent = c;
    b.addEventListener("click", () => showSkills(i));
    tabs.appendChild(b);
  });
  function showSkills(i) {
    $$(".skill-tab", tabs).forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
    const { core, fam } = skills[cats[i]];
    grid.innerHTML = [
      ...core.map((s) => `<span class="chip core">${s}</span>`),
      ...fam.map((s) => `<span class="chip fam">${s}</span>`),
    ].join("");
    $$(".chip", grid).forEach((el, k) => (el.style.animationDelay = `${k * 18}ms`));
  }
  showSkills(0);

  /* ---------- Copy email ---------- */
  const toast = $("#toast");
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
  };
  $("#copyEmail").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("prasannavanga9@gmail.com");
      showToast("Email copied to clipboard ✓");
    } catch {
      showToast("prasannavanga9@gmail.com");
    }
  });

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Neural network canvas ---------- */
  const canvas = $("#neural");
  const ctx = canvas.getContext("2d");
  let W, H, nodes = [], raf;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.offsetWidth;
    H = canvas.offsetHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(90, Math.floor((W * H) / 16000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const maxD = 140;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > W) a.vx *= -1;
      if (a.y < 0 || a.y > H) a.vy *= -1;

      const dmx = a.x - mouse.x, dmy = a.y - mouse.y;
      const dm = Math.hypot(dmx, dmy);
      if (dm < 160) {
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.35 * (1 - dm / 160)})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < maxD) {
          ctx.strokeStyle = `rgba(129, 140, 248, ${0.16 * (1 - d / maxD)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.fillStyle = i % 3 === 0 ? "rgba(34, 211, 238, 0.8)" : "rgba(167, 139, 250, 0.7)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); reduceMotion ? drawStatic() : draw(); });
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  function drawStatic() { draw(); cancelAnimationFrame(raf); }
  const heroObserver = new IntersectionObserver((entries) => {
    if (reduceMotion) return;
    if (entries[0].isIntersecting) { cancelAnimationFrame(raf); draw(); }
    else cancelAnimationFrame(raf);
  });
  if (reduceMotion) drawStatic(); else heroObserver.observe(canvas);
})();
