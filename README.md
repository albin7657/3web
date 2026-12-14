# TaskFlow – Node.js + MongoDB Task Manager

A simple task manager (Express + MongoDB) whose development and deployment are run with
**Git, GitHub Actions, Docker, Docker Compose and Kubernetes**.

## Project structure

```
taskflow/
├── .github/workflows/ci.yml   # GitHub Actions pipeline
├── k8s/                       # Kubernetes manifests
│   ├── mongo.yaml
│   └── app-deployment.yaml
├── public/index.html          # Frontend
├── scripts/build-check.js     # "npm run build" check
├── src/
│   ├── app.js                 # Express app
│   ├── server.js              # Entry point (connects to MongoDB)
│   ├── models/Task.js
│   └── routes/tasks.js
├── tests/app.test.js          # Jest + Supertest tests
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## API

| Method | Route            | Description        |
|--------|------------------|--------------------|
| GET    | `/health`        | App and DB status  |
| GET    | `/api/tasks`     | List tasks         |
| POST   | `/api/tasks`     | Create `{ title }` |
| PATCH  | `/api/tasks/:id` | Update a task      |
| DELETE | `/api/tasks/:id` | Delete a task      |

---

## 1. Configure Git and connect to GitHub

```bash
git config --global user.name  "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main

cd taskflow
git init
git add .
git commit -m "Initial commit: TaskFlow Node.js app"

# First create an empty repo named "taskflow" on github.com
git remote add origin https://github.com/<your-username>/taskflow.git
git push -u origin main
```

## 2. Feature branch, then a Pull Request

```bash
git checkout -b feature/task-stats
```

Make the code change: add this route to `src/routes/tasks.js`, **above** the `router.patch(...)` line:

```js
// GET /api/tasks/stats - task summary
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Task.countDocuments();
    const completed = await Task.countDocuments({ completed: true });
    res.json({ total, completed, pending: total - completed });
  } catch (err) {
    next(err);
  }
});
```

```bash
git add .
git commit -m "feat: add /api/tasks/stats endpoint"
git push -u origin feature/task-stats
```

On GitHub, open **Pull requests → New pull request** with base `main` and compare `feature/task-stats`.
Wait for the CI checks to pass, then click **Merge pull request**. Then update your local copy:

```bash
git checkout main
git pull origin main
```

## 3. GitHub Actions (`.github/workflows/ci.yml`)

- Runs on **every push** (any branch), on PRs to `main`, and manually.
- Job `build`: checkout, set up Node 18 and 20, `npm install`, `npm run build`, `npm test`.
- Job `docker` (only on pushes to `main`): builds the image and pushes `taskflow:<version>` and `taskflow:latest` to Docker Hub.

For the docker job, add these repo secrets under **Settings → Secrets and variables → Actions**:
- `DOCKERHUB_USERNAME`: your Docker Hub username
- `DOCKERHUB_TOKEN`: a Docker Hub access token (Docker Hub → Account Settings → Personal access tokens)

Take the screenshot from the **Actions** tab after a green run.

## 4. Run locally (optional, needs a local MongoDB)

```bash
npm install
npm run build
npm test
npm start            # http://localhost:3000
```

## 5. Build, tag and push the Docker image manually

```bash
docker login
docker build -t taskflow:1.0.0 .
docker tag taskflow:1.0.0 albinaaby2004/taskflow:1.0.0
docker tag taskflow:1.0.0 albinaaby2004/taskflow:latest
docker push albinaaby2004/taskflow:1.0.0
docker push albinaaby2004/taskflow:latest
docker images | grep taskflow
```

Docker Hub link: `https://hub.docker.com/r/albinaaby2004/taskflow`

## 6. Deploy with Docker Compose (app + MongoDB)

```bash
cp .env.example .env          # Windows: copy .env.example .env, then edit the values
docker compose up -d --build
docker compose ps             # screenshot of running containers
docker compose logs -f app
curl http://localhost:3000/health
```

- **Networking:** both services share the `taskflow-net` bridge network. The app reaches MongoDB by the hostname `mongo`, and MongoDB's port is not published to the host.
- **Persistent storage:** the named volume `mongo-data` is mounted at `/data/db`. Tasks survive restarts:

```bash
docker compose down           # stops the containers and keeps the volume
docker compose up -d          # tasks are still there
docker volume ls              # shows the volume as taskflow_mongo-data (prefix = folder name)
docker compose down -v        # also deletes the data
```

## 7. Kubernetes deployment and update (Minikube / Docker Desktop)

```bash
kubectl apply -f k8s/mongo.yaml
kubectl apply -f k8s/app-deployment.yaml
kubectl get pods,svc

# Access the app
minikube service taskflow-app --url     # Minikube
# or open http://localhost:30080        # Docker Desktop Kubernetes
```

**Rolling update evidence:** bump `"version"` in `package.json` to `1.0.1`, then build and push `taskflow:1.0.1`, then:

```bash
kubectl set image deployment/taskflow-app taskflow=albinaaby2004/taskflow:1.0.1
kubectl set env deployment/taskflow-app APP_VERSION=1.0.1
kubectl rollout status deployment/taskflow-app
kubectl rollout history deployment/taskflow-app
kubectl describe deployment taskflow-app | grep Image
curl http://<url>/health      # shows "version": "1.0.1"
```

## Submission checklist

- [ ] GitHub repository link
- [ ] Screenshot of a successful GitHub Actions run
- [ ] Docker Hub image link and version tag
- [ ] `docker compose ps` screenshot and the app in the browser
- [ ] `kubectl rollout status` / `history` output and the app reachable after deployment
