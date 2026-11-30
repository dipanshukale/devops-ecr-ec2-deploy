import express from "express";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  mkdir,
  readFile,
  writeFile,
  rename,
} from "node:fs/promises";

const app = express();
const port = Number(process.env.PORT) || 4000;
const root = path.dirname(fileURLToPath(import.meta.url));

const dataDir = process.env.DATA_DIR || "/app/data";
const dataFile = path.join(dataDir, "deploytrack.json");

app.use(express.json());

const minutesAgo = (minutes) =>
  new Date(Date.now() - minutes * 60 * 1000).toISOString();

function timestampFromLegacyTime(value) {
  const match = typeof value === "string"
    ? value.match(/^(\d+)\s+(min(?:ute)?s?|h(?:ou)?rs?|days?) ago$/i)
    : null;

  if (!match) return new Date().toISOString();

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = unit.startsWith("m")
    ? 60 * 1000
    : unit.startsWith("h")
      ? 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;

  return new Date(Date.now() - amount * multiplier).toISOString();
}

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "deploytrack-backend",
  });
});

// Initial data used only when the persistent data file doesn't exist.
const initialProjects = [
  { id: "prj_01", name: "Acme Storefront", repo: "acme/storefront", color: "violet" },
  { id: "prj_02", name: "Marketing site", repo: "acme/marketing-site", color: "blue" },
  { id: "prj_03", name: "Payments API", repo: "acme/payments-api", color: "orange" },
  { id: "prj_04", name: "Customer dashboard", repo: "acme/customer-dashboard", color: "green" },
];

const initialDeployments = [
  { id: "dpl_8f31c", projectId: "prj_01", environment: "Production", status: "success", branch: "main", commit: "a91c4f2", message: "Add product recommendations", author: "Olivia Chen", initials: "OC", createdAt: minutesAgo(2), duration: "1m 24s" },
  { id: "dpl_7c20a", projectId: "prj_03", environment: "Production", status: "building", branch: "main", commit: "d82e1b9", message: "Improve webhook retry handling", author: "Marcus Lee", initials: "ML", createdAt: minutesAgo(6), duration: "Building…" },
  { id: "dpl_6a09e", projectId: "prj_02", environment: "Preview", status: "success", branch: "feat/spring-campaign", commit: "c04f78d", message: "Update spring campaign landing page", author: "Sofia Ramirez", initials: "SR", createdAt: minutesAgo(18), duration: "48s" },
  { id: "dpl_5b82d", projectId: "prj_04", environment: "Production", status: "failed", branch: "main", commit: "f63a2d1", message: "Add account activity filters", author: "Noah Williams", initials: "NW", createdAt: minutesAgo(32), duration: "26s" },
  { id: "dpl_4e18f", projectId: "prj_01", environment: "Preview", status: "success", branch: "fix/cart-empty-state", commit: "3eb12c8", message: "Fix cart empty state", author: "Olivia Chen", initials: "OC", createdAt: minutesAgo(60), duration: "1m 02s" },
  { id: "dpl_3d71b", projectId: "prj_03", environment: "Staging", status: "success", branch: "release/v2.8", commit: "b217e6a", message: "Prepare v2.8 release", author: "Ethan Park", initials: "EP", createdAt: minutesAgo(120), duration: "54s" },
  { id: "dpl_2c45a", projectId: "prj_02", environment: "Production", status: "success", branch: "main", commit: "e09a334", message: "Optimize hero image loading", author: "Sofia Ramirez", initials: "SR", createdAt: minutesAgo(180), duration: "39s" },
  { id: "dpl_1a93f", projectId: "prj_04", environment: "Preview", status: "cancelled", branch: "feat/team-invites", commit: "7a2c01e", message: "Add team invitations", author: "Noah Williams", initials: "NW", createdAt: minutesAgo(300), duration: "12s" },
];

let projects = initialProjects;
let deployments = initialDeployments;

// Serialize writes so concurrent updates don't overwrite each other.
let persistenceQueue = Promise.resolve();

function persistState() {
  const snapshot = JSON.stringify({ projects, deployments }, null, 2);

  persistenceQueue = persistenceQueue.then(async () => {
    await mkdir(dataDir, { recursive: true });

    const tempFile = `${dataFile}.tmp`;

    await writeFile(tempFile, snapshot, "utf8");
    await rename(tempFile, dataFile);
  });

  return persistenceQueue;
}

async function loadState() {
  await mkdir(dataDir, { recursive: true });

  try {
    const contents = await readFile(dataFile, "utf8");
    const state = JSON.parse(contents);

    if (!Array.isArray(state.projects) || !Array.isArray(state.deployments)) {
      throw new Error("Persistent data file has an invalid structure.");
    }

    projects = state.projects;
    let migratedTimestamps = false;
    deployments = state.deployments.map((deployment) => {
      if (deployment.createdAt) return deployment;
      migratedTimestamps = true;
      return {
        ...deployment,
        createdAt: timestampFromLegacyTime(deployment.time),
      };
    });

    if (migratedTimestamps) await persistState();

    console.log(`Loaded ${projects.length} projects and ${deployments.length} deployments.`);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    console.log("No existing data found. Initializing default data.");
    await persistState();
  }
}

app.get("/api/projects", (_req, res) => {
  res.json(projects);
});

app.get("/api/deployments", (req, res) => {
  const { status, environment, projectId, search } = req.query;

  const filtered = deployments.filter((deployment) => {
    const project = projects.find((item) => item.id === deployment.projectId);

    const matchesSearch = !search || [
      deployment.message,
      deployment.branch,
      deployment.commit,
      deployment.author,
      project?.name,
    ].some((value) =>
      value?.toLowerCase().includes(String(search).toLowerCase())
    );

    return (!status || deployment.status === status)
      && (!environment || deployment.environment === environment)
      && (!projectId || deployment.projectId === projectId)
      && matchesSearch;
  });

  res.json(filtered);
});

app.get("/api/stats", (_req, res) => {
  const completed = deployments.filter(
    (deployment) => deployment.status !== "building"
  );

  const successful = completed.filter(
    (deployment) => deployment.status === "success"
  ).length;

  res.json({
    totalDeployments: deployments.length,
    successfulDeployments: successful,
    successRate: completed.length
      ? Math.round((successful / completed.length) * 100)
      : 0,
    activeProjects: projects.length,
    productionDeployments: deployments.filter(
      (deployment) => deployment.environment === "Production"
    ).length,
  });
});

app.post("/api/deployments", async (req, res, next) => {
  try {
    const { projectId, environment, branch } = req.body ?? {};
    const project = projects.find((item) => item.id === projectId);

    if (
      !project ||
      !["Production", "Staging", "Preview"].includes(environment) ||
      typeof branch !== "string" ||
      !branch.trim()
    ) {
      return res.status(400).json({
        error: "Choose a project, environment, and branch to deploy.",
      });
    }

    const deployment = {
      id: `dpl_${Math.random().toString(16).slice(2, 7)}`,
      projectId,
      environment,
      status: "building",
      branch: branch.trim(),
      commit: Math.random().toString(16).slice(2, 9),
      message: `Manual deployment from ${branch.trim()}`,
      author: "You",
      initials: "YO",
      createdAt: new Date().toISOString(),
      duration: "Building…",
    };

    deployments = [deployment, ...deployments];

    await persistState();

    res.status(201).json(deployment);

    setTimeout(async () => {
      deployments = deployments.map((item) =>
        item.id === deployment.id
          ? { ...item, status: "success", duration: "42s" }
          : item
      );

      try {
        await persistState();
        console.log(`Deployment ${deployment.id} completed and saved.`);
      } catch (error) {
        console.error("Failed to persist deployment completion:", error);
      }
    }, 8000);
  } catch (error) {
    next(error);
  }
});

if (process.env.NODE_ENV === "production") {
  const clientDist = path.resolve(root, "../../frontend/dist");

  app.use(express.static(clientDist));

  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

async function start() {
  await loadState();

  app.listen(port, () => {
    console.log(`DeployTrack API listening on port ${port}`);
    console.log(`Persistent storage: ${dataFile}`);
  });
}

start().catch((error) => {
  console.error("Failed to initialize DeployTrack:", error);
  process.exit(1);
});
