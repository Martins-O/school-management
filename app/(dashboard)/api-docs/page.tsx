'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Code2,
  ExternalLink,
  Lock,
  Search,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';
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
  description?: string;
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
  openapi?: string;
  info?: { title?: string; version?: string; description?: string };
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

const methodStyles: Record<HttpMethod, string> = {
  get: 'bg-info-light text-info',
  post: 'bg-success-light text-success',
  put: 'bg-accent-light text-accent-dark',
  patch: 'bg-warning-light text-warning',
  delete: 'bg-danger-light text-danger',
};

const tagOrder = [
  'Students',
  'Staff',
  'Classes',
  'Attendance',
  'Grades',
  'Finance',
  'Report Cards',
  'Notifications',
  'School',
  'Analytics',
  'Feedback',
  'Admin',
  'Feature Flags',
  'Rate Limits',
  'System',
];

function refName(ref: string): string {
  return ref.split('/').pop() ?? '';
}

function schemaType(schema?: SchemaObject): string {
  if (!schema) return 'any';
  if (schema.type === 'array') return `${schemaType(schema.items)}[]`;
  const type = schema.type ?? 'object';
  return schema.format ? `${type} (${schema.format})` : type;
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

  function resolveParameter(param: ParameterObject): ParameterObject {
    if (param.$ref) {
      const found = spec?.components?.parameters?.[refName(param.$ref)];
      if (found) return found;
    }
    return param;
  }

  function resolveSchema(schema?: SchemaObject): SchemaObject | undefined {
    if (!schema) return undefined;
    if (schema.$ref) {
      return spec?.components?.schemas?.[refName(schema.$ref)] ?? schema;
    }
    return schema;
  }

  const endpoints = useMemo<Endpoint[]>(() => {
    if (!spec?.paths) return [];
    const list: Endpoint[] = [];
    for (const [path, operations] of Object.entries(spec.paths)) {
      for (const method of METHODS) {
        const op = operations[method];
        if (!op) continue;
        list.push({
          key: `${method}-${path}`,
          method,
          path,
          tag: op.tags?.[0] ?? 'Other',
          summary: op.summary ?? path,
          description: op.description ?? '',
          parameters: (op.parameters ?? []).map((p) => {
            if (p.$ref) return spec.components?.parameters?.[refName(p.$ref)] ?? p;
            return p;
          }),
          requestBody: op.requestBody,
          responses: op.responses ?? {},
        });
      }
    }
    return list.sort((a, b) => {
      const tagDiff = tagOrder.indexOf(a.tag) - tagOrder.indexOf(b.tag);
      if (tagOrder.indexOf(a.tag) === -1 && tagOrder.indexOf(b.tag) === -1) {
        return a.tag.localeCompare(b.tag) || a.path.localeCompare(b.path);
      }
      return tagDiff || a.path.localeCompare(b.path);
    });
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
      const existing = map.get(endpoint.tag) ?? [];
      existing.push(endpoint);
      map.set(endpoint.tag, existing);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const serverUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="animate-in fade-in space-y-6">
      <PageHeader
        title="API reference"
        subtitle="Explore the endpoints that power EduCore. Select an endpoint to see its parameters, request body, and responses."
        actions={
          spec?.info?.version ? (
            <Badge variant="primary" size="md">OpenAPI {spec.info.version}</Badge>
          ) : undefined
        }
      />

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Code2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Endpoints</p>
              <p className="font-display text-2xl font-semibold leading-tight text-text-primary">{endpoints.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-info-light text-info">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Resource groups</p>
              <p className="font-display text-2xl font-semibold leading-tight text-text-primary">{Math.max(0, tags.length - 1)}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-light text-success">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Authentication</p>
              <p className="font-display text-xl font-semibold leading-tight text-text-primary">Session cookie</p>
            </div>
          </div>
        </div>
      </div>

      {spec?.info?.description && (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary-light/60 p-4 text-sm leading-relaxed text-text-secondary">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>{spec.info.description.trim()}</p>
        </div>
      )}

      {/* Filters */}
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

      {spec && filtered.length === 0 && (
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
              const resolvedBodySchema = resolveSchema(endpoint.requestBody?.content?.['application/json']?.schema);
              const propertyEntries = Object.entries(resolvedBodySchema?.properties ?? {});
              const requiredFields = resolvedBodySchema?.required ?? [];
              const responseEntries = Object.entries(endpoint.responses);

              return (
                <div
                  key={endpoint.key}
                  className={`overflow-hidden rounded-2xl border bg-surface transition-all ${
                    open ? 'border-primary/30 shadow-md' : 'border-border shadow-xs hover:border-border-strong'
                  }`}
                >
                  <button
                    onClick={() => setExpandedKey(open ? null : endpoint.key)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
                  >
                    <span className={`w-[62px] shrink-0 rounded-lg px-2.5 py-1 text-center font-mono text-[10px] font-bold uppercase tracking-wider ${methodStyles[endpoint.method]}`}>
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
                          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                            <table className="min-w-full divide-y divide-border text-left text-xs">
                              <thead className="bg-background/60 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                <tr>
                                  <th className="px-4 py-2.5">Name</th>
                                  <th className="px-4 py-2.5">In</th>
                                  <th className="px-4 py-2.5">Type</th>
                                  <th className="px-4 py-2.5">Required</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {endpoint.parameters.map((param) => {
                                  const resolved = resolveParameter(param);
                                  return (
                                    <tr key={`${resolved.name}-${resolved.in}`}>
                                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-text-primary">{resolved.name ?? '—'}</td>
                                      <td className="whitespace-nowrap px-4 py-2.5 text-text-secondary">{resolved.in ?? '—'}</td>
                                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-text-secondary">{schemaType(resolved.schema)}</td>
                                      <td className="whitespace-nowrap px-4 py-2.5 text-text-secondary">{resolved.required ? 'Yes' : 'No'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {endpoint.requestBody && (
                        <div>
                          <h3 className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                            Request body
                            <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[10px] normal-case tracking-normal text-text-secondary">application/json</span>
                          </h3>
                          {propertyEntries.length > 0 ? (
                            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                              <table className="min-w-full divide-y divide-border text-left text-xs">
                                <thead className="bg-background/60 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                  <tr>
                                    <th className="px-4 py-2.5">Field</th>
                                    <th className="px-4 py-2.5">Type</th>
                                    <th className="px-4 py-2.5">Required</th>
                                    <th className="px-4 py-2.5">Details</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {propertyEntries.map(([name, rawSchema]) => {
                                    const schema = resolveSchema(rawSchema);
                                    return (
                                      <tr key={name}>
                                        <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-text-primary">{name}</td>
                                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-text-secondary">{schemaType(schema)}</td>
                                        <td className="whitespace-nowrap px-4 py-2.5 text-text-secondary">{requiredFields.includes(name) ? 'Yes' : 'No'}</td>
                                        <td className="px-4 py-2.5 text-text-secondary">
                                          {schema?.enum ? `One of: ${schema.enum.join(', ')}` : schema?.description ?? '—'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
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

                      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-text-muted">
                          <Lock className="h-3.5 w-3.5" /> Tenant scoped from the signed-in session
                        </span>
                        {serverUrl && (
                          <span className="hidden items-center gap-1.5 truncate font-mono text-[10px] text-text-muted sm:inline-flex">
                            {serverUrl}
                            <ExternalLink className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
