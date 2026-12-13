"use client";

import {
  Button,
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
  Spinner,
  Title3,
  tokens,
  type TableColumnDefinition,
} from "@fluentui/react-components";
import { ArrowClockwiseRegular } from "@fluentui/react-icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorSchema } from "@/shared/http";
import { columnSizingOptions, sandboxColumns } from "./sandbox-columns.tsx";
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

type ListStyles = ReturnType<typeof useStyles>;

async function fetchSandboxes(): Promise<SandboxRow[]> {
  const response = await fetch("/api/sandboxes?includeStopped=1");
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(apiErrorSchema.parse(data).error.message);
  }
  return listSandboxesResponseSchema.parse(data).sandboxes;
}

function filterSandboxes(
  rows: readonly SandboxRow[],
  query: string,
  stateFilter: SandboxStateFilter,
): SandboxRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (stateFilter !== "all" && row.state !== stateFilter) return false;
    if (needle.length > 0 && !row.id.toLowerCase().includes(needle)) {
      return false;
    }
    return true;
  });
}

const stateFilterSet: ReadonlySet<string> = new Set([
  "all",
  "running",
  "stopped",
]);

function isSandboxStateFilter(
  value: string | undefined,
): value is SandboxStateFilter {
  return value !== undefined && stateFilterSet.has(value);
}

function stateFilterLabel(stateFilter: SandboxStateFilter): string {
  if (stateFilter === "all") return "Todos";
  if (stateFilter === "running") return "Em execução";
  return "Encerradas";
}

function ListHeader({
  styles,
  loading,
  onRefresh,
  onCreate,
}: {
  readonly styles: ListStyles;
  readonly loading: boolean;
  readonly onRefresh: () => void;
  readonly onCreate: () => void;
}) {
  return (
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
          onClick={() => {
            onRefresh();
          }}
        >
          Atualizar
        </Button>
        <Button
          appearance="primary"
          onClick={() => {
            onCreate();
          }}
        >
          Criar
        </Button>
      </div>
    </div>
  );
}

function ListFilters({
  styles,
  query,
  stateFilter,
  onQueryChange,
  onStateFilterChange,
}: {
  readonly styles: ListStyles;
  readonly query: string;
  readonly stateFilter: SandboxStateFilter;
  readonly onQueryChange: (query: string) => void;
  readonly onStateFilterChange: (filter: SandboxStateFilter) => void;
}) {
  return (
    <div className={styles.filters}>
      <Field label="Filtrar por id">
        <Input
          value={query}
          placeholder="Trecho do id…"
          onChange={(_, data) => {
            onQueryChange(data.value);
          }}
        />
      </Field>
      <Field label="Estado">
        <Dropdown
          value={stateFilterLabel(stateFilter)}
          selectedOptions={[stateFilter]}
          onOptionSelect={(_, data) => {
            if (isSandboxStateFilter(data.optionValue)) {
              onStateFilterChange(data.optionValue);
            }
          }}
        >
          <Option value="running">Em execução</Option>
          <Option value="stopped">Encerradas</Option>
          <Option value="all">Todos</Option>
        </Dropdown>
      </Field>
    </div>
  );
}

function SandboxTable({
  styles,
  items,
  columns,
}: {
  readonly styles: ListStyles;
  readonly items: SandboxRow[];
  readonly columns: TableColumnDefinition<SandboxRow>[];
}) {
  return (
    <div className={styles.gridWrap}>
      <DataGrid
        className={styles.grid}
        items={items}
        columns={columns}
        sortable
        resizableColumns
        resizableColumnsOptions={{ autoFitColumns: true }}
        columnSizingOptions={columnSizingOptions}
        defaultSortState={{
          sortColumn: "createdAt",
          sortDirection: "descending",
        }}
        getRowId={(item: SandboxRow) => item.id}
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
              {({ renderCell }) => (
                <DataGridCell>{renderCell(item)}</DataGridCell>
              )}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGrid>
    </div>
  );
}

function useSandboxRows() {
  const [rows, setRows] = useState<SandboxRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchSandboxes());
    } catch (cause) {
      if (!(cause instanceof Error)) throw cause;
      setError(cause.message);
      setRows(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const state = { cancelled: false };
    void (async () => {
      try {
        const items = await fetchSandboxes();
        if (state.cancelled) return;
        setRows(items);
      } catch (cause) {
        if (state.cancelled) return;
        if (!(cause instanceof Error)) throw cause;
        setError(cause.message);
        setRows(null);
      } finally {
        if (!state.cancelled) setLoading(false);
      }
    })();
    return () => {
      state.cancelled = true;
    };
  }, []);

  return { rows, loading, error, load };
}

export function SandboxListPage() {
  const styles = useStyles();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<SandboxStateFilter>("running");
  const { rows, loading, error, load } = useSandboxRows();

  const columns = useMemo(
    () => sandboxColumns(styles),
    [styles],
  );

  const filtered = useMemo(
    () => (rows === null ? [] : filterSandboxes(rows, query, stateFilter)),
    [rows, query, stateFilter],
  );

  return (
    <div className={styles.stack}>
      <ListHeader
        styles={styles}
        loading={loading}
        onRefresh={() => {
          void load();
        }}
        onCreate={() => {
          router.push("/sandboxes/new");
        }}
      />
      <ListFilters
        styles={styles}
        query={query}
        stateFilter={stateFilter}
        onQueryChange={(value) => {
          setQuery(value);
        }}
        onStateFilterChange={(filter) => {
          setStateFilter(filter);
        }}
      />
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
        <SandboxTable styles={styles} items={filtered} columns={columns} />
      ) : null}
    </div>
  );
}
