/**
 * Guard against tenant-scoping regressions (AGENTS.md §3.2, §11).
 *
 * Scans every API route handler for Mongoose query calls on tenant-owned
 * models and fails when the call (and any local filter variable it uses) does
 * not mention `schoolId`. Add an explicit
 * `// tenant-scope-ignore: <reason>` comment for the few intentional
 * cross-tenant scans (cron jobs, admin roots, token hashes).
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const TENANT_MODELS = new Set([
  'Attendance',
  'Class',
  'Counter',
  'EmailQueue',
  'Feedback',
  'Fee',
  'FeeStructure',
  'Grade',
  'IdempotencyCache',
  'Notification',
  'PasswordResetToken',
  'RefreshToken',
  'ReportCardTemplate',
  'Student',
  'Subject',
  'TermRemark',
  'Timetable',
  'TimetableReminder',
  'User',
]);

const QUERY_OPS = new Set([
  'find',
  'findOne',
  'findById',
  'findByIdAndUpdate',
  'findByIdAndDelete',
  'findOneAndUpdate',
  'findOneAndDelete',
  'updateOne',
  'updateMany',
  'deleteOne',
  'deleteMany',
  'countDocuments',
  'exists',
  'aggregate',
  'distinct',
  'bulkWrite',
]);

const API_ROOT = path.resolve(process.cwd(), 'app/api');

function collectRouteFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      collectRouteFiles(full, out);
    } else if (entry.name === 'route.ts') {
      out.push(full);
    }
  }
  return out;
}

function rootIdentifier(node: ts.Node): string | null {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return rootIdentifier(node.expression);
  if (ts.isCallExpression(node)) return rootIdentifier(node.expression);
  return null;
}

interface Violation {
  file: string;
  line: number;
  message: string;
}

const violations: Violation[] = [];

for (const file of collectRouteFiles(API_ROOT)) {
  const text = fs.readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const lines = text.split('\n');

  // Map local variable names to the text of their initializer. Routes often
  // build a filter once (`const filter = studentFilter(schoolId, ...)`) and
  // pass the variable to several queries.
  const declarations = new Map<string, string[]>();
  const collectDeclarations = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const list = declarations.get(node.name.text) ?? [];
      list.push(node.initializer.getText(source));
      declarations.set(node.name.text, list);
    }
    ts.forEachChild(node, collectDeclarations);
  };
  collectDeclarations(source);

  const declarationHasScope = (name: string, seen: Set<string>, depth = 0): boolean => {
    if (depth > 3 || seen.has(name)) return false;
    seen.add(name);
    const inits = declarations.get(name) ?? [];
    return inits.some((init) => {
      if (/\bschoolId\b/.test(init)) return true;
      if (depth === 3) return false;
      const identifiers = init.match(/[A-Za-z_$][\w$]*/g) ?? [];
      return identifiers.some((id) => declarationHasScope(id, seen, depth + 1));
    });
  };

  const nodeHasScope = (node: ts.Node): boolean => {
    if (/\bschoolId\b/.test(node.getText(source))) return true;
    let found = false;
    const checkIdentifiers = (child: ts.Node) => {
      if (found) return;
      if (ts.isIdentifier(child)) {
        if (/schoolId/i.test(child.text)) {
          found = true;
          return;
        }
        if (declarationHasScope(child.text, new Set())) {
          found = true;
          return;
        }
      }
      ts.forEachChild(child, checkIdentifiers);
    };
    checkIdentifiers(node);
    return found;
  };

  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const op = node.expression.name.text;
      if (QUERY_OPS.has(op)) {
        const model = rootIdentifier(node.expression.expression);
        if (model && TENANT_MODELS.has(model)) {
          const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
          const nearby = [lines[line - 1] ?? '', lines[line - 2] ?? ''].join('\n');
          const ignored = /tenant-scope-ignore/.test(nearby);
          if (!ignored && !nodeHasScope(node)) {
            violations.push({
              file: path.relative(process.cwd(), file),
              line,
              message: `${model}.${op}() has no schoolId filter`,
            });
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  // Strengthened aggregate guard: every $lookup sub-pipeline must also scope
  // by schoolId, otherwise a tenant's join can leak rows from another tenant.
  const lookupRegex = /\$lookup\s*:/g;
  let m: RegExpExecArray | null;
  while ((m = lookupRegex.exec(text)) !== null) {
    const window = text.slice(m.index, m.index + 400);
    if (!/\bschoolId\b/.test(window)) {
      const line = text.slice(0, m.index).split('\n').length;
      violations.push({
        file: path.relative(process.cwd(), file),
        line,
        message: `$lookup has no schoolId filter (aggregate join may leak cross-tenant)`,
      });
    }
  }
}

if (violations.length > 0) {
  console.error('Tenant-scoping check failed:\n');
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} — ${v.message}`);
  }
  console.error(
    '\nAdd a schoolId filter, or add `// tenant-scope-ignore: <reason>` for an intentional all-tenant scan.'
  );
  process.exit(1);
}

console.log('Tenant-scoping check passed (all tenant model queries include schoolId).');
