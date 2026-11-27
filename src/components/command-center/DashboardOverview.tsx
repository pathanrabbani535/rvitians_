import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { OverviewRange } from '../../utils/commandCenterLogic';
import {
  ccFetch,
  formatShortDate,
  formatStatusLabel,
  statusClass,
  type CcOverviewData,
  type CcViewProps,
} from './ccClient';

interface DashboardOverviewProps extends CcViewProps {
  initialOverview: CcOverviewData | null;
}

export function DashboardOverview({
  initialOverview,
  onNavigateView,
  onRefreshShell,
  onToast,
}: DashboardOverviewProps) {
  const [range, setRange] = useState<OverviewRange>(initialOverview?.range || '30d');
  const [overview, setOverview] = useState<CcOverviewData | null>(initialOverview);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialOverview && initialOverview.range === range) {
      setOverview(initialOverview);
    }
  }, [initialOverview, range]);

  async function loadRange(nextRange: OverviewRange) {
    setRange(nextRange);
    setBusy(true);
    const res = await ccFetch<{ overview: CcOverviewData }>(
      `/api/rvit/cc/overview?range=${encodeURIComponent(nextRange)}`,
    );
    setBusy(false);
    if (!res.ok) {
      onToast(res.data.error || 'Unable to refresh overview.', 'error');
      return;
    }
    setOverview(res.data.overview);
  }

  if (!overview) {
    return (
      <div className="cc-empty">
        <strong>Loading Command Center metrics...</strong>
      </div>
    );
  }

  const { kpis } = overview;
  const maxTrend = Math.max(1, ...overview.trendDays.map((d) => d.count));

  return (
    <div>
      <div className="cc-view-head">
        <div>
          <h1 className="cc-view-title">Operations Overview</h1>
          <p className="cc-view-sub">
            Live status across client inquiries, Talksy AI project triage, active delivery, recruitment, and CMS.
          </p>
        </div>
        <div className="cc-actions-row">
          <label htmlFor="cc-overview-range" className="sr-only">
            Overview date range
          </label>
          <select
            id="cc-overview-range"
            aria-label="Overview date range"
            className="cc-select"
            style={{ width: 'auto', height: 32, padding: '0 10px' }}
            value={range}
            onChange={(e) => void loadRange(e.target.value as OverviewRange)}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
          <button
            type="button"
            className="cc-btn"
            disabled={busy}
            onClick={() => {
              void loadRange(range);
              void onRefreshShell();
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busy ? 'Syncing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 9 Clickable KPI Cards */}
      <div className="cc-kpi-grid">
        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('inquiries')}>
          <span className="cc-kpi-label">Contact Inquiries</span>
          <span className="cc-kpi-val">{kpis.totalInquiries}</span>
          <span className="cc-kpi-meta">{kpis.newInquiries} new awaiting review</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('requests')}>
          <span className="cc-kpi-label">Scoped Project Requests</span>
          <span className="cc-kpi-val">{kpis.totalRequests}</span>
          <span className="cc-kpi-meta">{kpis.awaitingTriage} pending engineering triage</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('active_projects')}>
          <span className="cc-kpi-label">Active Projects</span>
          <span className="cc-kpi-val">{kpis.activeProjects}</span>
          <span className="cc-kpi-meta">{kpis.inDevelopmentProjects} actively in development</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('careers')}>
          <span className="cc-kpi-label">Career Applications</span>
          <span className="cc-kpi-val">{kpis.totalCareers}</span>
          <span className="cc-kpi-meta">{kpis.newCareers} unreviewed profiles</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('positions')}>
          <span className="cc-kpi-label">Open Positions</span>
          <span className="cc-kpi-val">{kpis.openPositions}</span>
          <span className="cc-kpi-meta">Hiring tracks live on /careers</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('portfolio')}>
          <span className="cc-kpi-label">Published Portfolio</span>
          <span className="cc-kpi-val">{kpis.publishedPortfolio}</span>
          <span className="cc-kpi-meta">Case studies live on site</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('social')}>
          <span className="cc-kpi-label">Active Social Channels</span>
          <span className="cc-kpi-val">{kpis.activeSocials}</span>
          <span className="cc-kpi-meta">Synced to Floating Share menu</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('talksy')}>
          <span className="cc-kpi-label">Talksy AI Queue</span>
          <span className="cc-kpi-val">{kpis.awaitingTriage}</span>
          <span className="cc-kpi-meta">Manage availability &amp; intake</span>
        </button>

        <button type="button" className="cc-kpi-card" onClick={() => onNavigateView('audit')}>
          <span className="cc-kpi-label">Unread Alerts</span>
          <span className="cc-kpi-val">{kpis.unreadNotifications}</span>
          <span className="cc-kpi-meta">Audit &amp; action notifications</span>
        </button>
      </div>

      {/* Pending Action Queue + 14-Day Activity Trend */}
      <div className="cc-grid-2">
        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Pending Action Queue</h2>
            <span className="cc-meta-line">Click any row to jump in</span>
          </div>
          <div className="cc-panel-body">
            {overview.actionQueue.map((item) => (
              <div key={item.id} className="cc-breakdown-row">
                <button
                  type="button"
                  onClick={() => onNavigateView(item.targetView)}
                  style={{
                    background: 'transparent',
                    border: 0,
                    padding: 0,
                    color: 'inherit',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontWeight: 500,
                  }}
                >
                  {item.title}
                </button>
                <span className={`cc-state cc-state-${item.severity} cc-tabular`}>{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">14-Day Inbound Activity</h2>
            <span className="cc-meta-line">Inquiries + Requests + Careers</span>
          </div>
          <div className="cc-panel-body">
            <div className="cc-trend-bars" role="img" aria-label="14 day inbound activity trend">
              {overview.trendDays.map((day) => {
                const heightPct = Math.max(8, Math.round((day.count / maxTrend) * 100));
                return (
                  <div key={day.date} className="cc-trend-col" title={`${day.date}: ${day.count} submissions`}>
                    <div className="cc-trend-bar" style={{ height: `${heightPct}%`, opacity: day.count > 0 ? 1 : 0.25 }} />
                    <span className="cc-trend-lbl">{day.label.split('/')[1]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Status Breakdown + Recruitment Pipeline */}
      <div className="cc-grid-2">
        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Project Request Status Breakdown</h2>
            <button type="button" className="cc-btn cc-btn-sm" onClick={() => onNavigateView('requests')}>
              Open Queue
            </button>
          </div>
          <div className="cc-panel-body">
            {overview.requestBreakdown.map((row) => (
              <div key={row.status} className="cc-breakdown-row">
                <span className={statusClass(row.status)}>{formatStatusLabel(row.status)}</span>
                <strong className="cc-tabular">{row.count}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Recruitment Pipeline</h2>
            <button type="button" className="cc-btn cc-btn-sm" onClick={() => onNavigateView('careers')}>
              Open ATS
            </button>
          </div>
          <div className="cc-panel-body">
            {overview.recruitmentBreakdown.map((row) => (
              <div key={row.status} className="cc-breakdown-row">
                <span className={statusClass(row.status)}>{formatStatusLabel(row.status)}</span>
                <strong className="cc-tabular">{row.count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Inquiries & Recent Project Requests */}
      <div className="cc-grid-2">
        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Recent Contact Inquiries</h2>
            <button type="button" className="cc-btn cc-btn-sm" onClick={() => onNavigateView('inquiries')}>
              View All
            </button>
          </div>
          <div className="cc-table-wrap">
            {overview.recentInquiries.length === 0 ? (
              <div className="cc-empty">
                <strong>No inquiries yet</strong>
                <span>Submissions from /contact appear here immediately.</span>
              </div>
            ) : (
              <table className="cc-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Client</th>
                    <th>Status</th>
                    <th className="num">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentInquiries.map((inq) => (
                    <tr
                      key={inq.referenceId}
                      className="cc-row-click"
                      onClick={() => onNavigateView('inquiries', inq.referenceId)}
                    >
                      <td className="cc-tabular">{inq.referenceId}</td>
                      <td>
                        <strong>{inq.fullName}</strong>
                        <div className="cc-meta-line">{inq.serviceRequired}</div>
                      </td>
                      <td>
                        <span className={statusClass(inq.status)}>{formatStatusLabel(inq.status)}</span>
                      </td>
                      <td className="num">{formatShortDate(inq.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="cc-panel">
          <div className="cc-panel-head">
            <h2 className="cc-panel-title">Recent Scoped Project Requests</h2>
            <button type="button" className="cc-btn cc-btn-sm" onClick={() => onNavigateView('requests')}>
              View All
            </button>
          </div>
          <div className="cc-table-wrap">
            {overview.recentRequests.length === 0 ? (
              <div className="cc-empty">
                <strong>No scoped requests yet</strong>
                <span>Talksy AI scoping submissions appear here for triage.</span>
              </div>
            ) : (
              <table className="cc-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Client &amp; Platform</th>
                    <th>Status</th>
                    <th className="num">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentRequests.map((req) => (
                    <tr
                      key={req.referenceId}
                      className="cc-row-click"
                      onClick={() => onNavigateView('requests', req.referenceId)}
                    >
                      <td className="cc-tabular">{req.referenceId}</td>
                      <td>
                        <strong>{req.draft.clientName}</strong>
                        <div className="cc-meta-line">{req.draft.recommendedPlatform}</div>
                      </td>
                      <td>
                        <span className={statusClass(req.status)}>{formatStatusLabel(req.status)}</span>
                      </td>
                      <td className="num">{formatShortDate(req.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
