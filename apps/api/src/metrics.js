const httpRequests = new Map();
const transfersTotal = new Map();
const authFailuresTotal = new Map();

function escapeLabelValue(val) {
  return String(val ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/"/g, '\\"');
}

function formatLabels(labels) {
  const entries = Object.entries(labels);
  if (entries.length === 0) return '';
  const inner = entries.map(([k, v]) => `${k}="${escapeLabelValue(v)}"`).join(',');
  return `{${inner}}`;
}

function incCounter(store, labels) {
  const key = JSON.stringify(labels);
  const existing = store.get(key);
  if (existing) {
    existing.value += 1;
  } else {
    store.set(key, { labels, value: 1 });
  }
}

export function recordHttpRequest(method, route, statusCode) {
  incCounter(httpRequests, {
    method: String(method || 'GET').toUpperCase(),
    route: String(route || 'unknown'),
    status: String(statusCode || 200),
  });
}

export function recordTransfer(status) {
  incCounter(transfersTotal, { status: String(status) });
}

export function recordAuthFailure(reason) {
  incCounter(authFailuresTotal, { reason: String(reason) });
}

function renderMetric(name, help, store) {
  const lines = [
    `# HELP ${name} ${help}`,
    `# TYPE ${name} counter`,
  ];
  if (store.size === 0) {
    lines.push(`${name} 0`);
  } else {
    for (const { labels, value } of store.values()) {
      lines.push(`${name}${formatLabels(labels)} ${value}`);
    }
  }
  return lines.join('\n');
}

export function renderPrometheusMetrics() {
  return [
    renderMetric(
      'finledger_http_requests_total',
      'Total HTTP requests handled by FinLedger API',
      httpRequests
    ),
    renderMetric(
      'finledger_transfers_total',
      'Total fund transfer attempts processed by FinLedger API',
      transfersTotal
    ),
    renderMetric(
      'finledger_auth_failures_total',
      'Total authentication failures on FinLedger API',
      authFailuresTotal
    ),
  ].join('\n\n') + '\n';
}
