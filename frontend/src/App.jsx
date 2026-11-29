import { useEffect, useMemo, useState } from "react";

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    folder: <><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10Z" /><path d="M3 10h18" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.4.8l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.4-.8l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.6l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.4-.8l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.4.8l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.5Z" transform="translate(-1 -1)" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    branch: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><circle cx="6" cy="18" r="2" /><path d="M6 8v8m12 0a6 6 0 0 0-6-6H8" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    external: <><path d="M14 3h7v7m0-7L10 14" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    github: <><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.9a3.4 3.4 0 0 0-.9-2.7c3-.3 6.1-1.5 6.1-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6S17.5 1.2 15 3a13.4 13.4 0 0 0-7 0C5.5 1.2 3.3 1.5 3.3 1.5a4.8 4.8 0 0 0-.1 3.6A5.2 5.2 0 0 0 1.8 8.7c0 5.2 3.1 6.4 6.1 6.7A3.4 3.4 0 0 0 7 18.1V22" transform="translate(2)" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatToday() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date()).toUpperCase();
}

function StatusBadge({ status }) {
  const labels = { success: "Ready", building: "Building", failed: "Failed", cancelled: "Canceled" };
  return <span className={`status-badge status-${status}`}><span className="status-dot" />{labels[status] ?? status}</span>;
}

function App() {
  const [deployments, setDeployments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [environmentFilter, setEnvironmentFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [activeNav, setActiveNav] = useState("Overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadData = async () => {
    try {
      const [deploymentResponse, projectsResponse, statsResponse] = await Promise.all([
        fetch("/api/deployments"),
        fetch("/api/projects"),
        fetch("/api/stats"),
      ]);
      if (![deploymentResponse, projectsResponse, statsResponse].every((response) => response.ok)) {
        throw new Error("The dashboard couldn't load its data. Check that the API server is running.");
      }
      const [deploymentData, projectData, statsData] = await Promise.all([
        deploymentResponse.json(),
        projectsResponse.json(),
        statsResponse.json(),
      ]);
      setDeployments(deploymentData);
      setProjects(projectData);
      setStats(statsData);
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Unable to connect to the API.");
    }
  };

  useEffect(() => {
    loadData();
    const timer = window.setInterval(loadData, 10000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleDeployments = useMemo(() => deployments.filter((deployment) => {
    const project = projects.find((item) => item.id === deployment.projectId);
    const matchesQuery = [deployment.message, deployment.branch, deployment.commit, deployment.author, project?.name]
      .some((value) => value?.toLowerCase().includes(query.toLowerCase()));
    return matchesQuery
      && (statusFilter === "all" || deployment.status === statusFilter)
      && (environmentFilter === "all" || deployment.environment === environmentFilter)
      && (projectFilter === "all" || deployment.projectId === projectFilter);
  }), [deployments, projects, query, statusFilter, environmentFilter, projectFilter]);

  const latestDeployment = deployments.find((deployment) => deployment.status === "success");
  const handleDeploy = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/deployments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: formData.get("projectId"),
          environment: formData.get("environment"),
          branch: formData.get("branch"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Deployment could not be started.");
      setNotice("Deployment started — it will appear at the top of your activity.");
      setModalOpen(false);
      await loadData();
      window.setTimeout(() => setNotice(""), 5000);
    } catch (submitError) {
      setError(submitError.message || "Deployment could not be started.");
    } finally {
      setSubmitting(false);
    }
  };

  const navigation = [
    { label: "Overview", icon: "grid" },
    { label: "Deployments", icon: "layers", count: deployments.length },
    { label: "Projects", icon: "folder", count: projects.length },
    { label: "Analytics", icon: "chart" },
  ];

  const selectNavigation = (label) => {
    setActiveNav(label);
    setMobileNavOpen(false);
    if (label === "Deployments") {
      document.getElementById("deployments")?.scrollIntoView({ behavior: "smooth" });
    } else if (label === "Projects") {
      document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
    } else if (label === "Overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (label === "Analytics") {
      setNotice("Release analytics are coming soon.");
      window.setTimeout(() => setNotice(""), 3500);
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={() => selectNavigation("Overview")} aria-label="DeployTrack home">
          <span className="brand-mark"><span /><span /><span /></span>
          <span className="brand-name">deploy<span>track</span></span>
        </a>
        <div className="workspace-switcher">
          <div className="workspace-avatar">A</div>
          <div className="workspace-copy"><strong>Acme, Inc.</strong><span>Free workspace</span></div>
          <span className="switcher-chevron">⌄</span>
        </div>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button key={item.label} className={`nav-item ${activeNav === item.label ? "nav-active" : ""}`} onClick={() => selectNavigation(item.label)}>
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
              {item.count !== undefined && <span className="nav-count">{item.count}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-project-heading">
          <span className="nav-section-label">YOUR PROJECTS</span>
          <button className="icon-button sidebar-add" onClick={() => { setNotice("Project creation is coming soon."); window.setTimeout(() => setNotice(""), 3500); }} aria-label="Add a project"><Icon name="plus" size={16} /></button>
        </div>
        <nav id="projects" className="project-nav" aria-label="Projects">
          {projects.map((project) => (
            <button key={project.id} className={`project-nav-item ${projectFilter === project.id ? "project-nav-selected" : ""}`} onClick={() => { setProjectFilter(projectFilter === project.id ? "all" : project.id); document.getElementById("deployments")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span className={`project-symbol symbol-${project.color}`}>{project.name.slice(0, 1)}</span>
              <span>{project.name}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-card-top"><span className="plan-icon">✳</span><span className="plan-tag">FREE PLAN</span></div>
            <strong>Good things are shipping.</strong>
            <p>You’ve used {Math.min(deployments.length, 8)} of 100 deployments this month.</p>
            <div className="plan-meter"><span style={{ width: `${Math.min(deployments.length, 8)}%` }} /></div>
            <button onClick={() => { setNotice("You're on the latest plan."); window.setTimeout(() => setNotice(""), 3000); }}>Explore plans <Icon name="arrow" size={13} /></button>
          </div>
          <button className="nav-item settings-link" onClick={() => { setNotice("Workspace settings are coming soon."); window.setTimeout(() => setNotice(""), 3500); }}><Icon name="settings" size={17} /><span>Settings</span></button>
          <div className="user-profile">
            <div className="user-avatar">JD</div>
            <div className="user-copy"><strong>Dipanshu Kale</strong><span>jordan@acme.co</span></div>
            <button className="profile-menu" aria-label="Profile menu">···</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNavOpen(!mobileNavOpen)} aria-label="Toggle navigation"><Icon name={mobileNavOpen ? "close" : "menu"} /></button>
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="system-status"><span className="live-dot" /> All systems operational</span>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => { setNotice("You’re all caught up."); window.setTimeout(() => setNotice(""), 3000); }}><Icon name="bell" size={18} /><i /></button>
            <div className="topbar-divider" />
            <div className="topbar-avatar">JD</div>
          </div>
        </header>

        <div className="page-wrap">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {formatToday()}</div>
              <h1>Good morning, Dipanshu Kale <span className="wave">✳</span></h1>
              <p className="welcome-subtitle">Here’s what’s happening across your projects today.</p>
            </div>
            <button className="primary-button" onClick={() => setModalOpen(true)}><Icon name="plus" size={17} /> New deployment</button>
          </section>

          {error && <div className="alert alert-error" role="alert"><span>{error}</span><button onClick={loadData}>Retry</button></div>}
          {notice && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={14} /></span>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><Icon name="close" size={14} /></button></div>}

          <section className="stats-grid" aria-label="Deployment overview">
            <article className="stat-card">
              <div className="stat-top"><span>Total deployments</span><span className="stat-icon icon-lilac"><Icon name="layers" size={17} /></span></div>
              <div className="stat-number">{stats ? formatNumber(stats.totalDeployments) : "—"}</div>
              <div className="stat-foot"><span className="trend-up"><Icon name="chart" size={13} /> 12.8%</span><span>vs. last month</span></div>
              <div className="sparkline spark-purple"><span style={{ height: "36%" }} /><span style={{ height: "52%" }} /><span style={{ height: "43%" }} /><span style={{ height: "69%" }} /><span style={{ height: "55%" }} /><span style={{ height: "81%" }} /><span style={{ height: "67%" }} /><span style={{ height: "100%" }} /></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Success rate</span><span className="stat-icon icon-mint"><Icon name="check" size={17} /></span></div>
              <div className="stat-number">{stats ? `${stats.successRate}%` : "—"}</div>
              <div className="stat-foot"><span className="trend-up"><Icon name="chart" size={13} /> 2.4%</span><span>vs. last month</span></div>
              <div className="sparkline spark-green"><span style={{ height: "44%" }} /><span style={{ height: "57%" }} /><span style={{ height: "51%" }} /><span style={{ height: "74%" }} /><span style={{ height: "69%" }} /><span style={{ height: "84%" }} /><span style={{ height: "77%" }} /><span style={{ height: "100%" }} /></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Active projects</span><span className="stat-icon icon-sky"><Icon name="folder" size={17} /></span></div>
              <div className="stat-number">{stats ? formatNumber(stats.activeProjects) : "—"}</div>
              <div className="stat-foot"><span className="stat-foot-neutral">Across your workspace</span></div>
              <div className="project-stack" aria-hidden="true"><span className="stack-violet">A</span><span className="stack-blue">M</span><span className="stack-orange">P</span><span className="stack-green">C</span><span className="stack-more">+0</span></div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Production deploys</span><span className="stat-icon icon-peach"><Icon name="chart" size={17} /></span></div>
              <div className="stat-number">{stats ? formatNumber(stats.productionDeployments) : "—"}</div>
              <div className="stat-foot"><span className="stat-foot-neutral">{latestDeployment ? `Latest ${latestDeployment.time}` : "No deployments yet"}</span></div>
              <div className="last-deploy"><span className="last-deploy-indicator"><Icon name="check" size={11} /></span><span>Latest deploy</span><strong>{latestDeployment?.id ?? "—"}</strong></div>
            </article>
          </section>

          <section className="content-grid">
            <div className="deployments-card" id="deployments">
              <div className="section-heading">
                <div><h2>Recent deployments</h2><p>A live feed of everything shipping across your workspace.</p></div>
                <button className="text-button" onClick={() => { setStatusFilter("all"); setEnvironmentFilter("all"); setProjectFilter("all"); setActiveNav("Deployments"); document.getElementById("deployments")?.scrollIntoView({ behavior: "smooth" }); }}>View all <Icon name="arrow" size={14} /></button>
              </div>
              <div className="table-toolbar">
                <label className="search-field"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search deployments..." aria-label="Search deployments" /><kbd>⌘ K</kbd></label>
                <div className="filter-group">
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                    <option value="all">All statuses</option><option value="success">Ready</option><option value="building">Building</option><option value="failed">Failed</option><option value="cancelled">Canceled</option>
                  </select>
                  <select value={environmentFilter} onChange={(event) => setEnvironmentFilter(event.target.value)} aria-label="Filter by environment">
                    <option value="all">All environments</option><option value="Production">Production</option><option value="Staging">Staging</option><option value="Preview">Preview</option>
                  </select>
                </div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>PROJECT / COMMIT</th><th>ENVIRONMENT</th><th>STATUS</th><th>AUTHOR</th><th>TIME</th><th /></tr></thead>
                  <tbody>
                    {visibleDeployments.map((deployment) => {
                      const project = projects.find((item) => item.id === deployment.projectId);
                      return <tr key={deployment.id}>
                        <td><div className="deployment-project"><span className={`project-symbol symbol-${project?.color ?? "violet"}`}>{project?.name.slice(0, 1) ?? "?"}</span><div className="deployment-detail"><strong>{project?.name ?? "Unknown project"}</strong><span><Icon name="branch" size={12} /> {deployment.branch} <i>·</i> <code>{deployment.commit}</code></span></div></div></td>
                        <td><span className={`environment-chip env-${deployment.environment.toLowerCase()}`}><span />{deployment.environment}</span></td>
                        <td><StatusBadge status={deployment.status} /></td>
                        <td><div className="author-cell"><span className={`author-avatar avatar-${deployment.initials.toLowerCase()}`}>{deployment.initials}</span><span>{deployment.author}</span></div></td>
                        <td><div className="time-cell"><span>{deployment.time}</span><small>{deployment.duration}</small></div></td>
                        <td><button className="row-action" aria-label={`Open ${deployment.id}`} onClick={() => { setNotice(`${deployment.id} · ${deployment.message}`); window.setTimeout(() => setNotice(""), 4000); }}><Icon name="external" size={15} /></button></td>
                      </tr>;
                    })}
                    {visibleDeployments.length === 0 && <tr><td className="empty-state" colSpan="6"><span className="empty-icon"><Icon name="search" size={20} /></span><strong>No deployments found</strong><span>Try adjusting your search or filters.</span><button onClick={() => { setQuery(""); setStatusFilter("all"); setEnvironmentFilter("all"); setProjectFilter("all"); }}>Clear filters</button></td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="table-footer"><span>Showing <strong>{visibleDeployments.length}</strong> of <strong>{deployments.length}</strong> deployments</span><button className="pagination-button" disabled><Icon name="chevron" size={15} /></button><button className="pagination-button pagination-next" disabled><Icon name="chevron" size={15} /></button></div>
            </div>

            <aside className="activity-card">
              <div className="activity-header"><div><h2>Activity</h2><p>What’s happening right now</p></div><button className="icon-button more-button" aria-label="More activity options">···</button></div>
              <div className="activity-feed">
                <div className="activity-item"><span className="activity-avatar activity-purple">OC</span><div><p><strong>Olivia Chen</strong> deployed <strong>Acme Storefront</strong> to production</p><span className="activity-time">2 minutes ago <i>·</i> <span className="activity-success">Ready</span></span></div></div>
                <div className="activity-item"><span className="activity-avatar activity-blue"><Icon name="branch" size={15} /></span><div><p>New preview created for <strong>spring-campaign</strong></p><span className="activity-time">18 minutes ago <i>·</i> Marketing site</span></div></div>
                <div className="activity-item"><span className="activity-avatar activity-orange">ML</span><div><p><strong>Marcus Lee</strong> pushed 3 commits to <strong>payments-api</strong></p><span className="activity-time">25 minutes ago <i>·</i> main</span></div></div>
                <div className="activity-item"><span className="activity-avatar activity-red"><span /></span><div><p>Deployment failed for <strong>Customer dashboard</strong></p><span className="activity-time">32 minutes ago <i>·</i> <span className="activity-failed">Needs attention</span></span></div></div>
                <div className="activity-item"><span className="activity-avatar activity-green"><Icon name="check" size={15} /></span><div><p><strong>Ethan Park</strong> deployed <strong>Payments API</strong> to staging</p><span className="activity-time">2 hours ago <i>·</i> Ready</span></div></div>
              </div>
              <button className="activity-link" onClick={() => { setActiveNav("Deployments"); document.getElementById("deployments")?.scrollIntoView({ behavior: "smooth" }); }}>View all activity <Icon name="arrow" size={14} /></button>
              <div className="status-summary">
                <div className="status-summary-header"><span>DEPLOYMENT HEALTH</span><span className="health-live"><span /> LIVE</span></div>
                <div className="health-row"><span><i className="health-dot health-good" /> Successful</span><strong>{deployments.filter((item) => item.status === "success").length}</strong></div>
                <div className="health-row"><span><i className="health-dot health-building" /> In progress</span><strong>{deployments.filter((item) => item.status === "building").length}</strong></div>
                <div className="health-row"><span><i className="health-dot health-bad" /> Needs attention</span><strong>{deployments.filter((item) => item.status === "failed").length}</strong></div>
              </div>
            </aside>
          </section>

          <footer className="page-footer"><span>© {new Date().getFullYear()} DeployTrack</span><div><button onClick={() => setNotice("Documentation is coming soon.")}>Documentation</button><button onClick={() => setNotice("Support: hello@deploytrack.dev")}>Support</button><a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub"><Icon name="github" size={15} /></a></div></footer>
        </div>
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
        <form className="deploy-modal" onSubmit={handleDeploy}>
          <div className="modal-heading"><div><span className="modal-icon"><Icon name="layers" size={19} /></span><h2>New deployment</h2><p>Choose what you’d like to ship.</p></div><button type="button" className="icon-button" onClick={() => setModalOpen(false)} aria-label="Close"><Icon name="close" /></button></div>
          <label className="form-label">Project<select name="projectId" required defaultValue={projects[0]?.id}><option value="" disabled>Select a project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
          <label className="form-label">Environment<select name="environment" required defaultValue="Production"><option>Production</option><option>Staging</option><option>Preview</option></select></label>
          <label className="form-label">Branch<input name="branch" defaultValue="main" required maxLength={120} placeholder="e.g. main" /></label>
          <div className="modal-note"><span className="live-dot" /> Your deployment will be built and tracked in real time.</div>
          {error && <div className="modal-error" role="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button className="primary-button" type="submit" disabled={submitting}><Icon name={submitting ? "clock" : "plus"} size={16} />{submitting ? "Starting…" : "Start deployment"}</button></div>
        </form>
      </div>}
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    </div>
  );
}

export default App;
