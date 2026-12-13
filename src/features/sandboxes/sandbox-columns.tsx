import {
  createTableColumn,
  PresenceBadge,
  TableCellLayout,
  type TableColumnDefinition,
  type TableColumnSizingOptions,
} from "@fluentui/react-components";
import type { SandboxRow } from "./types/sandbox-record.ts";

function formatWhen(value: string | null): string {
  if (value === null) return "—";
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeValue(value: string | null): number {
  if (value === null) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}


function stateLabel(state: SandboxRow["state"]): string {
  return state === "running" ? "Em execução" : "Encerrada";
}

export type SandboxListStyles = {
  readonly id: string;
  readonly muted: string;
};

export const columnSizingOptions: TableColumnSizingOptions = {
  id: { minWidth: 160, defaultWidth: 280, idealWidth: 360 },
  state: { minWidth: 120, defaultWidth: 140, idealWidth: 150 },
  templateId: { minWidth: 96, defaultWidth: 120, idealWidth: 140 },
  createdAt: { minWidth: 132, defaultWidth: 150, idealWidth: 160 },
  expiresAt: { minWidth: 132, defaultWidth: 150, idealWidth: 160 },
};


export function sandboxColumns(
  styles: SandboxListStyles,
): TableColumnDefinition<SandboxRow>[] {
  return [
    createTableColumn<SandboxRow>({
      columnId: "id",
      compare: (a, b) => a.id.localeCompare(b.id),
      renderHeaderCell: () => "Id",
      renderCell: (item) => (
        <TableCellLayout truncate title={item.id}>
          <span className={styles.id}>{item.id}</span>
        </TableCellLayout>
      ),
    }),
    createTableColumn<SandboxRow>({
      columnId: "state",
      compare: (a, b) => a.state.localeCompare(b.state),
      renderHeaderCell: () => "Estado",
      renderCell: (item) => (
        <TableCellLayout
          media={
            <PresenceBadge
              status={item.state === "running" ? "available" : "offline"}
              size="extra-small"
            />
          }
        >
          {stateLabel(item.state)}
        </TableCellLayout>
      ),
    }),
    createTableColumn<SandboxRow>({
      columnId: "templateId",
      compare: (a, b) => a.templateId.localeCompare(b.templateId),
      renderHeaderCell: () => "Template",
      renderCell: (item) => (
        <TableCellLayout truncate>
          <span className={styles.muted}>{item.templateId}</span>
        </TableCellLayout>
      ),
    }),
    createTableColumn<SandboxRow>({
      columnId: "createdAt",
      compare: (a, b) => timeValue(a.createdAt) - timeValue(b.createdAt),
      renderHeaderCell: () => "Criada",
      renderCell: (item) => (
        <TableCellLayout truncate>
          <span className={styles.muted}>{formatWhen(item.createdAt)}</span>
        </TableCellLayout>
      ),
    }),
    createTableColumn<SandboxRow>({
      columnId: "expiresAt",
      compare: (a, b) => timeValue(a.expiresAt) - timeValue(b.expiresAt),
      renderHeaderCell: () => "Expira",
      renderCell: (item) => (
        <TableCellLayout truncate>
          <span className={styles.muted}>{formatWhen(item.expiresAt)}</span>
        </TableCellLayout>
      ),
    }),
  ];
}

