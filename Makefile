.DEFAULT_GOAL := help

# ==========================================
# Configuration
# ==========================================

PROJECT := oi-boy-dev
REGION := australia-southeast1
ZONE := australia-southeast1-a
WEB_URL := https://oi-boy.ayan-dev.online
CMS_URL := https://cms.ayan-dev.online
WP_VM := oi-boy-wordpress
MYSQL_VM := oi-boy-mysql
N8N_VM := oi-boy-n8n

VMS := $(WP_VM) $(MYSQL_VM) $(N8N_VM)

PUBLIC_IP := 136.82.219.84
WP_PRIVATE_IP := 10.10.1.2
N8N_URL := http://127.0.0.1:5678

ANSIBLE_DIR := ansible
TF_DIR := infrastructure/environments/dev
WEB_DIR := apps/web

.PHONY: test-visual test-visual-update test-visual-report
test-visual:
	cd $(WEB_DIR) && npm run test:visual

test-visual-update:
	cd $(WEB_DIR) && npm run test:visual:update

test-visual-report:
	cd $(WEB_DIR) && npm run test:visual:report

# Local, disposable Firestore only; no Docker or cloud credentials.
.PHONY: test-learning-plan-firestore
test-learning-plan-firestore:
	cd $(WEB_DIR) && npm run test:firestore

REGISTRY := $(REGION)-docker.pkg.dev/$(PROJECT)/oi-boy
TAG ?= latest

# ==========================================
# Help
# ==========================================

.PHONY: help

help:
	@echo "Oi-Boy Infrastructure Management"
	@echo ""
	@echo "GCP:"
	@echo "  make account"
	@echo "  make status"
	@echo "  make start-vms"
	@echo "  make stop-vms"
	@echo "  make firewall"
	@echo "  make start-cms"
	@echo "  make stop-cms"
	@echo "  make start-n8n"
	@echo "  make stop-n8n"
	@echo ""
	@echo "SSH:"
	@echo "  make ssh-wordpress"
	@echo "  make ssh-mysql"
	@echo "  make ssh-n8n"
	@echo "  make n8n-tunnel"
	@echo ""
	@echo "Terraform:"
	@echo "  make tf-init"
	@echo "  make tf-fmt"
	@echo "  make tf-validate"
	@echo "  make tf-plan"
	@echo "  make tf-apply"
	@echo "  make tf-output"
	@echo "  make tf-state"
	@echo ""
	@echo "Ansible:"
	@echo "  make ping"
	@echo "  make syntax-check"
	@echo "  make install-docker"
	@echo "  make deploy-mysql"
	@echo "  make deploy-wordpress"
	@echo "  make deploy-n8n"
	@echo ""
	@echo "Docker:"
	@echo "  make docker-status"
	@echo "  make logs-wordpress"
	@echo "  make logs-mysql"
	@echo "  make logs-n8n"
	@echo "  make restart-wordpress"
	@echo "  make restart-mysql"
	@echo "  make restart-n8n"
	@echo "  make mysql-shell"
	@echo ""
	@echo "Health:"
	@echo "  make health"
	@echo "  make health-web"
	@echo "  make health-wordpress"
	@echo "  make health-tls"
	@echo "  make health-n8n"
	@echo ""
	@echo "Vault:"
	@echo "  make vault-mysql"
	@echo "  make vault-n8n"
	@echo "  make vault-edit-mysql"
	@echo "  make vault-edit-n8n"
	@echo ""
	@echo "Next.js:"
	@echo "  make web-dev"
	@echo "  make web-build TAG=v4"
	@echo "  make web-push TAG=v4"
	@echo "  make registry-auth"
	@echo "  make cloud-run-status"
	@echo ""
	@echo "Content:"
	@echo "  make import-lesson FILE=path/to/lesson.json"
	@echo "Tests:"
	@echo "  make test-learning-plan-firestore (Java 21+, local emulator only)"
# ==========================================
# Google Cloud
# ==========================================

.PHONY: account status start-vms stop-vms firewall
.PHONY: start-cms stop-cms start-n8n stop-n8n

account:
	gcloud auth list
	gcloud config get-value project

status:
	gcloud compute instances list \
		--project=$(PROJECT)

start-vms:
	gcloud compute instances start $(VMS) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

stop-vms:
	gcloud compute instances stop $(VMS) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

firewall:
	gcloud compute firewall-rules list \
		--project=$(PROJECT)

start-cms:
	gcloud compute instances start $(MYSQL_VM) $(WP_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

stop-cms:
	gcloud compute instances stop $(MYSQL_VM) $(WP_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

start-n8n:
	gcloud compute instances start $(N8N_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

stop-n8n:
	gcloud compute instances stop $(N8N_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT)

# ==========================================
# SSH & IAP
# ==========================================

.PHONY: ssh-wordpress ssh-mysql ssh-n8n n8n-tunnel

ssh-wordpress:
	gcloud compute ssh $(WP_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT) \
		--tunnel-through-iap

ssh-mysql:
	gcloud compute ssh $(MYSQL_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT) \
		--tunnel-through-iap

ssh-n8n:
	gcloud compute ssh $(N8N_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT) \
		--tunnel-through-iap

n8n-tunnel:
	@echo "Open http://localhost:5678"
	@echo "Press Ctrl+C to close the tunnel"
	gcloud compute ssh $(N8N_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT) \
		--tunnel-through-iap \
		-- -L 127.0.0.1:5678:127.0.0.1:5678 \
		-o ExitOnForwardFailure=yes \
		-N

# ==========================================
# Terraform
# ==========================================

.PHONY: tf-init tf-fmt tf-validate tf-plan tf-apply
.PHONY: tf-output tf-state

tf-init:
	terraform -chdir=$(TF_DIR) init

tf-fmt:
	terraform fmt -recursive infrastructure

tf-validate:
	terraform -chdir=$(TF_DIR) validate

tf-plan:
	terraform -chdir=$(TF_DIR) plan -out=dev.tfplan

tf-apply:
	terraform -chdir=$(TF_DIR) apply dev.tfplan

tf-output:
	terraform -chdir=$(TF_DIR) output

tf-state:
	terraform -chdir=$(TF_DIR) state list

# ==========================================
# Ansible
# ==========================================

.PHONY: ping syntax-check install-docker
.PHONY: deploy-mysql deploy-wordpress deploy-n8n

ping:
	cd $(ANSIBLE_DIR) && ansible all -m ping

syntax-check:
	cd $(ANSIBLE_DIR) && \
		ansible-playbook playbooks/install-docker.yml --syntax-check && \
		ansible-playbook playbooks/deploy-mysql.yml --syntax-check && \
		ansible-playbook playbooks/deploy-wordpress.yml --syntax-check && \
		ansible-playbook playbooks/deploy-n8n.yml --syntax-check

install-docker:
	cd $(ANSIBLE_DIR) && \
		ansible-playbook playbooks/install-docker.yml

deploy-mysql:
	cd $(ANSIBLE_DIR) && \
		ansible-playbook playbooks/deploy-mysql.yml

deploy-wordpress:
	cd $(ANSIBLE_DIR) && \
		ansible-playbook playbooks/deploy-wordpress.yml

deploy-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible-playbook playbooks/deploy-n8n.yml

# ==========================================
# Docker
# ==========================================

.PHONY: docker-status
.PHONY: logs-wordpress logs-mysql logs-n8n
.PHONY: restart-wordpress restart-mysql restart-n8n
.PHONY: mysql-shell

docker-status:
	cd $(ANSIBLE_DIR) && \
		ansible all -b -m command -a "docker ps -a"

logs-wordpress:
	cd $(ANSIBLE_DIR) && \
		ansible wordpress -b -m command \
		-a "docker logs --tail 50 $(WP_VM)"

logs-mysql:
	cd $(ANSIBLE_DIR) && \
		ansible mysql -b -m command \
		-a "docker logs --tail 50 $(MYSQL_VM)"

logs-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible n8n -b -m command \
		-a "docker logs --tail 50 $(N8N_VM)"

restart-wordpress:
	cd $(ANSIBLE_DIR) && \
		ansible wordpress -b -m command \
		-a "docker restart $(WP_VM)"

restart-mysql:
	cd $(ANSIBLE_DIR) && \
		ansible mysql -b -m command \
		-a "docker restart $(MYSQL_VM)"

restart-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible n8n -b -m command \
		-a "docker restart $(N8N_VM)"

mysql-shell:
	gcloud compute ssh $(MYSQL_VM) \
		--zone=$(ZONE) \
		--project=$(PROJECT) \
		--tunnel-through-iap \
		--command="sudo docker exec -it -e MYSQL_HISTFILE=/dev/null $(MYSQL_VM) mysql -u root -p" \
		-- -t

# ==========================================
# Health Checks
# ==========================================

.PHONY: health health-web health-wordpress
.PHONY: health-tls health-n8n

health: health-web health-wordpress health-tls health-n8n

health-web:
	curl --fail-with-body -sS --max-time 30 \
		$(WEB_URL)/api/health
	@echo ""

health-wordpress:
	curl --fail-with-body -sS --max-time 30 \
		$(WEB_URL)/api/health/wordpress
	@echo ""

health-tls:
	cd $(ANSIBLE_DIR) && \
		ansible n8n -b -m command \
		-a "curl --fail-with-body -sS --max-time 15 --cacert /opt/n8n/tls/ca.crt -I https://$(WP_PRIVATE_IP)/wp-json/wp/v2/posts"

health-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible n8n -b -m command \
		-a "curl --fail-with-body -sS --max-time 15 http://127.0.0.1:5678/healthz"
# ==========================================
# Ansible Vault
# ==========================================

.PHONY: vault-mysql vault-n8n
.PHONY: vault-edit-mysql vault-edit-n8n

vault-mysql:
	cd $(ANSIBLE_DIR) && \
		ansible-vault view secrets/mysql.yml

vault-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible-vault view secrets/n8n.yml

vault-edit-mysql:
	cd $(ANSIBLE_DIR) && \
		ansible-vault edit secrets/mysql.yml

vault-edit-n8n:
	cd $(ANSIBLE_DIR) && \
		ansible-vault edit secrets/n8n.yml

# ==========================================
# Next.js & Artifact Registry
# ==========================================

.PHONY: web-dev web-build web-push
.PHONY: registry-auth cloud-run-status

web-dev:
	cd $(WEB_DIR) && npm run dev

registry-auth:
	gcloud auth configure-docker $(REGION)-docker.pkg.dev

web-build:
	docker build \
		--platform linux/amd64 \
		--build-arg NEXT_PUBLIC_FIREBASE_API_KEY \
		--build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN \
		--build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID \
		-t $(REGISTRY)/web:$(TAG) \
		$(WEB_DIR)

web-push:
	docker push $(REGISTRY)/web:$(TAG)

cloud-run-status:
	gcloud run services describe oi-boy-web \
		--region=$(REGION) \
		--project=$(PROJECT)

# ==========================================
# Content Management
# ==========================================

.PHONY: import-lesson

import-lesson:
	@test -n "$(FILE)" || (echo "Usage: make import-lesson FILE=path/to/lesson.json"; exit 1)
	@test -f "$(FILE)" || (echo "File not found: $(FILE)"; exit 1)
	cd $(WEB_DIR) && \
		npx --no-install tsx scripts/validate-lesson.ts "$(abspath $(FILE))"
	@TOKEN=$$(security find-generic-password \
		-a "$$USER" \
		-s "oi-boy-n8n-import" \
		-w) && \
		test -n "$$TOKEN" && \
		cd $(WEB_DIR) && \
		OI_BOY_IMPORT_TOKEN="$$TOKEN" npx --no-install tsx scripts/import-lesson.ts \
			"$(abspath $(FILE))" "$(N8N_URL)/webhook/import-lesson"

# Disposable local WordPress integration tests; never a deployment target.
.PHONY: test-import-wordpress
test-import-wordpress:
	@test -n "$(OI_BOY_ACF_SOURCE)" || (echo "Set OI_BOY_ACF_SOURCE to an extracted ACF plugin directory"; exit 1)
	docker compose -p oi-boy-import-regression -f wordpress/tests/compose.yaml up -d --wait
	docker compose -p oi-boy-import-regression -f wordpress/tests/compose.yaml exec -T wordpress php /tests/import-regression.php
