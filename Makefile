.PHONY: install build lint fix test check mutation rehearse

# invariant: an install replaces the dependencies a running gate reads, so every path that installs (`install`, and any target that depends on `node_modules/.install`) asks the toolchain's `gate-lock` first, which refuses while another gate holds `.artifacts/gate.lock`; a checkout with no install yet holds no gate.
node_modules/.install: package-lock.json $(wildcard .artifacts/packages/*.tgz)
	@if [ -x node_modules/.bin/typescript ]; then npx typescript gate-lock; fi
	npm ci
	@touch node_modules/.install

install: node_modules/.install

build: node_modules/.install
	npm run build

# invariant: the package judges its own pages, through the build it would publish.
lint: build
	npm run lint

fix: build
	npx typescript fix

test: build
	npx typescript test

mutation: build
	npx typescript mutation $(MUTATION_ARGS)

# invariant: the four targets are one gate: `TYPESCRIPT_GATE` names this recipe's shell, which `check` and `mutation` hold the checkout in the name of, and whose own builds the lock never refuses.
check: node_modules/.install
	@TYPESCRIPT_GATE=$$$$:$(CURDIR) $(MAKE) --no-print-directory lint test mutation

# outside: needs docker and the network; `check` never calls it, and a release runs it on its commit before the tag.
rehearse: node_modules/.install
	npx typescript rehearse $(REHEARSE_ARGS)
