-- Presets sobre a mesma imagem. Ajuste digests após o build/sync.
INSERT INTO templates (
  id, label, description, enabled, default_ttl_seconds,
  vcpu_count, memory_mib, max_vcpu_count, max_memory_mib, networking,
  build_id, r2_prefix, kernel_sha256, rootfs_sha256, manifest_sha256
) VALUES
(
  'base', 'Base · 1 vCPU · 256 MiB', 'Sem rede', 1, 300,
  1, 256, 1, 256, 0, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
),
(
  'base-md', 'Base · 2 vCPU · 512 MiB', 'Sem rede', 1, 300,
  2, 512, 2, 512, 0, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
),
(
  'base-lg', 'Base · 2 vCPU · 1 GiB', 'Sem rede', 1, 300,
  2, 1024, 2, 1024, 0, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
),
(
  'base-net', 'Base net · 1 vCPU · 256 MiB', 'Egress IPv4 via uplink do operador', 1, 300,
  1, 256, 1, 256, 1, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
),
(
  'base-net-md', 'Base net · 2 vCPU · 512 MiB', 'Egress IPv4 via uplink do operador', 1, 300,
  2, 512, 2, 512, 1, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
),
(
  'base-net-lg', 'Base net · 2 vCPU · 1 GiB', 'Egress IPv4 via uplink do operador', 1, 300,
  2, 1024, 2, 1024, 1, 'base-local', 'templates/base-local',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000'
)
ON CONFLICT(id) DO UPDATE SET
  label=excluded.label,
  description=excluded.description,
  enabled=excluded.enabled,
  default_ttl_seconds=excluded.default_ttl_seconds,
  vcpu_count=excluded.vcpu_count,
  memory_mib=excluded.memory_mib,
  max_vcpu_count=excluded.max_vcpu_count,
  max_memory_mib=excluded.max_memory_mib,
  networking=excluded.networking,
  build_id=excluded.build_id,
  r2_prefix=excluded.r2_prefix,
  kernel_sha256=excluded.kernel_sha256,
  rootfs_sha256=excluded.rootfs_sha256,
  manifest_sha256=excluded.manifest_sha256,
  updated_at=CURRENT_TIMESTAMP;
