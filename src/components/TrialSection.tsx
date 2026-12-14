import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Eye } from 'lucide-react';
import { TARGET_AUDIENCES } from '../data/adScriptData';

interface TrialSectionProps {
  sharedUrl: string;
}

export const TrialSection: React.FC<TrialSectionProps> = ({ sharedUrl }) => {
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [role, setRole] = useState('IT Manager');
  const [endpointBand, setEndpointBand] = useState('50–250 endpoints');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail.trim());
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!emailOk) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }
    setErrorMsg(null);
    setSubmitted(true);
  };

  return (
    <section
      id="targeting"
      className="border-t border-slate-200 bg-slate-50 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Targeting Spec for IT Managers, Security Analysts, MSPs */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-blue-700 mb-2">
              Campaign Targeting &amp; Buyer Fit
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Built for Teams Securing Hybrid Endpoints
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              From finding to fixed—automatically. NexSightS replaces fragmented vulnerability scanners, antivirus consoles, and RMM graphs for three core buyer groups.
            </p>

            <div className="mt-7 space-y-4">
              {TARGET_AUDIENCES.map((aud) => (
                <div
                  key={aud.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {aud.role}
                    </h3>
                    <span className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                      {aud.metricHighlight}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    <span className="font-medium text-slate-800">Challenge: </span>
                    {aud.painPoint}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    <span className="font-medium text-slate-900">Console outcome: </span>
                    {aud.consoleOutcome}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Try NexSightS Free + View-Only Shared Link */}
          <div
            id="trial"
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
          >
            <h3 className="font-display text-xl font-bold text-slate-900">
              Try NexSightS Free
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              No credit card required · Deploy across on-prem, cloud, or remote endpoints.
            </p>

            {/* Direct View-Only Shared Console Link */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Eye className="h-3.5 w-3.5 text-blue-700" />
                  <span>Live Shared View (View Only)</span>
                </span>
                <a
                  href={sharedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap"
                >
                  <span>Inspect Dashboard</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {submitted ? (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Trial workspace request received</span>
                </div>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                  We prepared an onboarding profile for{' '}
                  <span className="font-medium">{fullName}</span> ({role},{' '}
                  {endpointBand}) at{' '}
                  <span className="font-mono text-xs">{workEmail}</span>.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={sharedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <span>Open View-Only Console</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFullName('');
                      setWorkEmail('');
                    }}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Submit another request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="ns-full-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="ns-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ns-work-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Work Email
                  </label>
                  <input
                    id="ns-work-email"
                    type="email"
                    required
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ns-role"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Primary Role
                    </label>
                    <select
                      id="ns-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="IT Manager">IT Manager</option>
                      <option value="Security Analyst">Security Analyst</option>
                      <option value="Managed Service Provider (MSP)">
                        Managed Service Provider (MSP)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ns-endpoints"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Endpoint Count
                    </label>
                    <select
                      id="ns-endpoints"
                      value={endpointBand}
                      onChange={(e) => setEndpointBand(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="Under 50 endpoints">Under 50 endpoints</option>
                      <option value="50–250 endpoints">50–250 endpoints</option>
                      <option value="250–1,000 endpoints">250–1,000 endpoints</option>
                      <option value="1,000+ endpoints">1,000+ endpoints</option>
                    </select>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-red-600" role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  Start Free Trial
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
