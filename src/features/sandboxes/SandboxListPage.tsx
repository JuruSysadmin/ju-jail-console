"use client";

import {
  Button,
  createTableColumn,
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridRow,
  Dropdown,
  Field,
  Input,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Option,
  PresenceBadge,
  Spinner,
  TableCellLayout,
  Title3,
  tokens,
  type TableColumnDefinition,
  type TableColumnSizingOptions,
} from "@fluentui/react-components";
import { ArrowClockwiseRegular } from "@fluentui/react-icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorSchema } from "@/shared/http";
import { listSandboxesResponseSchema } from "./schema.ts";
import type {
  SandboxRow,
  SandboxStateFilter,
} from "./types/sandbox-record.ts";

const useStyles = makeStyles({
  stack: {
    display: "grid",
    gap: tokens.spacingVerticalL,
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalM,
  },
  titleBlock: {
    display: "grid",
    gap: tokens.spacingVerticalXXS,
  },
  title: {
    margin: 0,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
  },
  filters: {
    display: "grid",
    gap: tokens.spacingHorizontalM,
    gridTemplateColumns: "minmax(12rem, 1fr) minmax(10rem, 14rem)",
    width: "100%",
    "@media (max-width: 640px)": {
      gridTemplateColumns: "1fr",
    },
  },
  gridWrap: {
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    overflowX: "auto",
  },
  grid: {
    width: "100%",
    minWidth: "36rem",
  },
  id: {
    display: "block",
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
    whiteSpace: "nowrap",
  },
  stopped: {
    opacity: 0.72,
  },
});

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

export function SandboxListPage() {
  const styles = useStyles();
  const router = useRouter();
  const [rows, setRows] = useState<SandboxRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<SandboxStateFilter>("running");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/sandboxes?includeStopped=1");
      const data: unknown = await response.json();
      if (!response.ok) {
        setError(apiErrorSchema.parse(data).error.message);
        setRows(null);
        return;
      }
      setRows(listSandboxesResponseSchema.parse(data).sandboxes);
    } catch (cause) {
      if (!(cause instanceof Error)) throw cause;
      setError(cause.message);
      setRows(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const columns = useMemo<TableColumnDefinition<SandboxRow>[]>(
    () => [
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
    ],
    [styles.id, styles.muted],
  );

  const columnSizingOptions = useMemo<TableColumnSizingOptions>(
    () => ({
      id: { minWidth: 160, defaultWidth: 280, idealWidth: 360 },
      state: { minWidth: 120, defaultWidth: 140, idealWidth: 150 },
      templateId: { minWidth: 96, defaultWidth: 120, idealWidth: 140 },
      createdAt: { minWidth: 132, defaultWidth: 150, idealWidth: 160 },
      expiresAt: { minWidth: 132, defaultWidth: 150, idealWidth: 160 },
      actions: { minWidth: 100, defaultWidth: 110, idealWidth: 120 },
    }),
    [],
  );

  const filtered = useMemo(() => {
    if (rows === null) return [];
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (stateFilter !== "all" && row.state !== stateFilter) return false;
      if (needle.length > 0 && !row.id.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [rows, query, stateFilter]);

  return (
    <div className={styles.stack}>
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <Title3 as="h1" id="sandboxes-heading" className={styles.title}>
            Sandboxes
          </Title3>
        </div>
        <div className={styles.actions}>
          <Button
            appearance="secondary"
            icon={<ArrowClockwiseRegular />}
            disabled={loading}
            onClick={() => void load()}
          >
            Atualizar
          </Button>
          <Button
            appearance="primary"
            onClick={() => router.push("/sandboxes/new")}
          >
            Criar
          </Button>
        </div>
      </div>

      <div className={styles.filters}>
        <Field label="Filtrar por id">
          <Input
            value={query}
            placeholder="Trecho do id…"
            onChange={(_, data) => setQuery(data.value)}
          />
        </Field>
        <Field label="Estado">
          <Dropdown
            value={
              stateFilter === "all"
                ? "Todos"
                : stateFilter === "running"
                  ? "Em execução"
                  : "Encerradas"
            }
            selectedOptions={[stateFilter]}
            onOptionSelect={(_, data) => {
              const next = data.optionValue;
              if (next === "all" || next === "running" || next === "stopped") {
                setStateFilter(next);
              }
            }}
          >
            <Option value="running">Em execução</Option>
            <Option value="stopped">Encerradas</Option>
            <Option value="all">Todos</Option>
          </Dropdown>
        </Field>
      </div>

      {error ? (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : null}

      {loading && rows === null ? (
        <Spinner label="Carregando sandboxes…" />
      ) : null}

      {!loading && rows !== null && filtered.length === 0 ? (
        <MessageBar intent="info" role="status">
          <MessageBarBody>
            Nenhuma sandbox neste filtro
            {query.trim().length > 0 ? ` para “${query.trim()}”` : ""}.
          </MessageBarBody>
        </MessageBar>
      ) : null}

      {filtered.length > 0 ? (
        <div className={styles.gridWrap}>
          <DataGrid
            className={styles.grid}
            items={filtered}
            columns={columns}
            sortable
            resizableColumns
            resizableColumnsOptions={{ autoFitColumns: true }}
            columnSizingOptions={columnSizingOptions}
            defaultSortState={{
              sortColumn: "createdAt",
              sortDirection: "descending",
            }}
            getRowId={(item) => item.id}
            size="small"
            focusMode="row_unstable"
            aria-labelledby="sandboxes-heading"
          >
            <DataGridHeader>
              <DataGridRow>
                {({ renderHeaderCell }) => (
                  <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>
                )}
              </DataGridRow>
            </DataGridHeader>
            <DataGridBody<SandboxRow>>
              {({ item, rowId }) => (
                <DataGridRow<SandboxRow>
                  key={rowId}
                  className={
                    item.state === "stopped" ? styles.stopped : undefined
                  }
                >
                  {({ renderCell, columnId }) => (
                    <DataGridCell
                      focusMode={columnId === "actions" ? "none" : undefined}
                    >
                      {renderCell(item)}
                    </DataGridCell>
                  )}
                </DataGridRow>
              )}
            </DataGridBody>
          </DataGrid>
        </div>
      ) : null}
    </div>
  );
}
