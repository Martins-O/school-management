'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, Loader2, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';

type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface SchemaObject {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  enum?: unknown[];
  items?: SchemaObject;
  properties?: Record<string, SchemaObject>;
  required?: string[];
}

interface ParameterObject {
  $ref?: string;
  name?: string;
  in?: string;
  required?: boolean;
  schema?: SchemaObject;
}

interface OperationObject {
  tags?: string[];
  summary?: string;
  description?: string;
  parameters?: ParameterObject[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: SchemaObject }>;
  };
  responses?: Record<string, { description?: string }>;
}

interface OpenApiSpec {
  info?: { version?: string; description?: string };
  paths?: Record<string, Partial<Record<HttpMethod, OperationObject>>>;
  components?: {
    parameters?: Record<string, ParameterObject>;
    schemas?: Record<string, SchemaObject>;
  };
}

interface Endpoint {
  key: string;
  method: HttpMethod;
  path: string;
  tag: string;
  summary: string;
  description: string;
  parameters: ParameterObject[];
  requestBody?: OperationObject['requestBody'];
  responses: Record<string, { description?: string }>;
}

const METHODS: HttpMethod[] = ['get', 'post', 'put', 'patch', 'delete'];

const METHOD_STYLES: Record<HttpMethod, string> = {
  get: 'bg-info-light text-info',
  post: 'bg-success-light text-success',
  put: 'bg-accent-light text-accent-dark',
  patch: 'bg-warning-light text-warning',
  delete: 'bg-danger-light text-danger',
};

function refName(ref: string): string {
  return ref.split('/').pop() ?? '';
}

function schemaType(schema?: SchemaObject): string {
  if (!schema) return 'any';
  if (schema.type === 'array') return `${schemaType(schema.items)}[]`;
  const type = schema.type ?? 'object';
  return schema.format ? `${type} (${schema.format})` : type;
}

function resolveSchema(spec: OpenApiSpec | null, schema?: SchemaObject): SchemaObject | undefined {
  if (!schema) return undefined;
  if (!schema.$ref) return schema;
  return spec?.components?.schemas?.[refName(schema.$ref)] ?? schema;
}

function SchemaTable({ columns, rows }: { columns: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="min-w-full divide-y divide-border text-left text-xs">
        <thead className="bg-background/60 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-4 py-2.5">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`px-4 py-2.5 text-text-secondary ${
                    cellIndex === row.length - 1 ? '' : 'whitespace-nowrap'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<OpenApiSpec | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('All');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/docs/openapi.json');
        if (!res.ok) throw new Error('Could not load the API specification');
        const json = (await res.json()) as OpenApiSpec;
        if (!cancelled) setSpec(json);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the API specification');
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const endpoints = useMemo<Endpoint[]>(() => {
    if (!spec?.paths) return [];
    const list: Endpoint[] = [];
    for (const [path, operations] of Object.entries(spec.paths)) {
      for (const method of METHODS) {
        const op = operations[method];
        if (!op) continue;
        list.push({
          key: `${method} ${path}`,
          method,
          path,
          tag: op.tags?.[0] ?? 'Other',
          summary: op.summary ?? path,
          description: op.description ?? '',
          parameters: (op.parameters ?? []).map((p) =>
            p.$ref ? spec.components?.parameters?.[refName(p.$ref)] ?? p : p
          ),
          requestBody: op.requestBody,
          responses: op.responses ?? {},
        });
      }
    }
    return list;
  }, [spec]);

  const tags = useMemo(() => ['All', ...Array.from(new Set(endpoints.map((e) => e.tag)))], [endpoints]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return endpoints.filter((endpoint) => {
      if (activeTag !== 'All' && endpoint.tag !== activeTag) return false;
      if (!query) return true;
      return (
        endpoint.path.toLowerCase().includes(query) ||
        endpoint.summary.toLowerCase().includes(query) ||
        endpoint.method.includes(query) ||
        endpoint.tag.toLowerCase().includes(query)
      );
    });
  }, [endpoints, search, activeTag]);

  const grouped = useMemo(() => {
    const map = new Map<string, Endpoint[]>();
    for (const endpoint of filtered) {
      map.set(endpoint.tag, [...(map.get(endpoint.tag) ?? []), endpoint]);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="animate-in fade-in space-y-6">
      <PageHeader
        title="API reference"
        subtitle="Explore the endpoints that power EDUControl. Select an endpoint to see its parameters, request body, and responses."
        actions={
          spec?.info?.version ? (
            <Badge variant="primary" size="md">OpenAPI {spec.info.version}</Badge>
          ) : undefined
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-danger/20 bg-danger-light p-4 text-sm font-medium text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {!spec && !error && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-20 text-sm text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-primary" /> Loading API reference...
        </div>
      )}

      {spec && (
        <>
          {spec.info?.description && (
            <p className="whitespace-pre-line rounded-2xl border border-primary/15 bg-primary-light/60 p-4 text-sm leading-relaxed text-text-secondary">
              {spec.info.description.trim()}
            </p>
          )}

          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search paths, methods, or summaries..."
                aria-label="Search API endpoints"
                className="h-10 w-full rounded-xl border border-border-strong/80 bg-background/50 pl-10 pr-4 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted focus:border-primary focus:bg-surface focus:outline-none focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(tag)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTag === tag
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-background text-text-secondary hover:bg-primary-light hover:text-primary'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border-strong/70 bg-surface/60 py-16 text-center">
              <Search className="mx-auto mb-3 h-6 w-6 text-text-muted" />
              <p className="text-sm font-semibold text-text-primary">No endpoints match your search</p>
              <p className="mt-1 text-xs text-text-secondary">Try a different path, method, or group.</p>
            </div>
          )}

          {grouped.map(([tag, tagEndpoints]) => (
            <section key={tag}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-text-primary">{tag}</h2>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  {tagEndpoints.length} {tagEndpoints.length === 1 ? 'endpoint' : 'endpoints'}
                </span>
              </div>

              <div className="space-y-2.5">
                {tagEndpoints.map((endpoint) => {
                  const open = expandedKey === endpoint.key;
                  const bodySchema = resolveSchema(
                    spec,
                    endpoint.requestBody?.content?.['application/json']?.schema
                  );
                  const bodyFields = Object.entries(bodySchema?.properties ?? {});
                  const requiredFields = bodySchema?.required ?? [];
                  const responseEntries = Object.entries(endpoint.responses);

                  return (
                    <div
                      key={endpoint.key}
                      className={`overflow-hidden rounded-2xl border bg-surface transition-all ${
                        open ? 'border-primary/30 shadow-md' : 'border-border shadow-xs hover:border-border-strong'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedKey(open ? null : endpoint.key)}
                        aria-expanded={open}
                        className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
                      >
                        <span className={`w-[62px] shrink-0 rounded-lg px-2.5 py-1 text-center font-mono text-[10px] font-bold uppercase tracking-wider ${METHOD_STYLES[endpoint.method]}`}>
                          {endpoint.method}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-mono text-xs font-semibold text-text-primary sm:text-sm">
                            {endpoint.path}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-text-secondary">{endpoint.summary}</span>
                        </span>
                        <ChevronDown className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${open ? 'rotate-180 text-primary' : ''}`} />
                      </button>

                      {open && (
                        <div className="space-y-6 border-t border-border bg-background/30 px-4 py-5 sm:px-5">
                          {endpoint.description && (
                            <p className="text-sm leading-relaxed text-text-secondary">{endpoint.description}</p>
                          )}

                          {endpoint.parameters.length > 0 && (
                            <div>
                              <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Parameters</h3>
                              <SchemaTable
                                columns={['Name', 'In', 'Type', 'Required']}
                                rows={endpoint.parameters.map((param) => [
                                  <span key="name" className="font-mono font-semibold text-text-primary">{param.name ?? '—'}</span>,
                                  param.in ?? '—',
                                  <span key="type" className="font-mono">{schemaType(param.schema)}</span>,
                                  param.required ? 'Yes' : 'No',
                                ])}
                              />
                            </div>
                          )}

                          {endpoint.requestBody && (
                            <div>
                              <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                                Request body
                                <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[10px] normal-case tracking-normal text-text-secondary">application/json</span>
                              </h3>
                              {bodyFields.length > 0 ? (
                                <SchemaTable
                                  columns={['Field', 'Type', 'Required', 'Details']}
                                  rows={bodyFields.map(([name, rawSchema]) => {
                                    const schema = resolveSchema(spec, rawSchema);
                                    return [
                                      <span key="name" className="font-mono font-semibold text-text-primary">{name}</span>,
                                      <span key="type" className="font-mono">{schemaType(schema)}</span>,
                                      requiredFields.includes(name) ? 'Yes' : 'No',
                                      schema?.enum ? `One of: ${schema.enum.join(', ')}` : schema?.description ?? '—',
                                    ];
                                  })}
                                />
                              ) : (
                                <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
                                  JSON request body{endpoint.requestBody.required ? ' (required)' : ''}.
                                </p>
                              )}
                            </div>
                          )}

                          {responseEntries.length > 0 && (
                            <div>
                              <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Responses</h3>
                              <div className="flex flex-wrap gap-2">
                                {responseEntries.map(([code, response]) => (
                                  <div key={code} className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
                                    <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                                      code.startsWith('2')
                                        ? 'bg-success-light text-success'
                                        : code.startsWith('4')
                                          ? 'bg-warning-light text-warning'
                                          : 'bg-danger-light text-danger'
                                    }`}>
                                      {code}
                                    </span>
                                    <span className="text-text-secondary">{response.description ?? 'Response'}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
