set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-Command"]

# List available recipes
default:
    @just --list

# Install dependencies
install:
    npm install

# Start dev server
dev:
    npm run dev

# Type-check and build for production
build:
    npm run build

# Serve the production build locally
preview: build
    npm run preview

# Run linter
lint:
    npm run lint

# Type-check without building
typecheck:
    npx tsc -b

# Lint, type-check and build
check: lint build

# Add runtime dependencies
add +packages:
    npm install {{packages}}

# Add dev dependencies
add-dev +packages:
    npm install -D {{packages}}

# Remove build output
clean:
    node -e "require('node:fs').rmSync('dist', { recursive: true, force: true })"
