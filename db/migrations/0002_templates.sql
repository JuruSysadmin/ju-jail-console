CREATE TABLE templates (
  id TEXT PRIMARY KEY NOT NULL
    CHECK (length(id) BETWEEN 1 AND 64 AND id GLOB '[a-z]*' AND id NOT GLOB '*[^a-z0-9_-]*'),
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  default_ttl_seconds INTEGER NOT NULL CHECK (default_ttl_seconds BETWEEN 30 AND 86400),
  vcpu_count INTEGER NOT NULL CHECK (vcpu_count BETWEEN 1 AND 32),
  memory_mib INTEGER NOT NULL CHECK (memory_mib BETWEEN 128 AND 32768 AND memory_mib % 128 = 0),
  max_vcpu_count INTEGER NOT NULL CHECK (max_vcpu_count BETWEEN 1 AND 32),
  max_memory_mib INTEGER NOT NULL CHECK (max_memory_mib BETWEEN 128 AND 32768 AND max_memory_mib % 128 = 0),
  networking INTEGER NOT NULL DEFAULT 0 CHECK (networking IN (0, 1)),
  build_id TEXT NOT NULL,
  r2_prefix TEXT NOT NULL,
  kernel_sha256 TEXT NOT NULL CHECK (length(kernel_sha256) = 64 AND kernel_sha256 GLOB '[0-9a-f]*'),
  rootfs_sha256 TEXT NOT NULL CHECK (length(rootfs_sha256) = 64 AND rootfs_sha256 GLOB '[0-9a-f]*'),
  manifest_sha256 TEXT NOT NULL CHECK (length(manifest_sha256) = 64 AND manifest_sha256 GLOB '[0-9a-f]*'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (max_vcpu_count >= vcpu_count),
  CHECK (max_memory_mib >= memory_mib)
) STRICT;

CREATE INDEX templates_enabled_label ON templates (enabled, label);
