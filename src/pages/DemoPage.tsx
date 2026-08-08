import { useNavigate } from 'react-router-dom'
import { Sparkles, ArrowRight, ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react'
import { demoScenarios } from '../data/demoScenarios'

export function DemoPage() {
  const navigate = useNavigate()

  const runScenario = (scenarioId: string) => {
    const scenario = demoScenarios.find((s) => s.id === scenarioId)
    if (scenario) {
      sessionStorage.setItem('bidhesh_draft_offer', JSON.stringify(scenario.offer))
      navigate('/verify')
    }
  }

  return (
    <div className="mx-auto max-w-4xl animate-slide-up px-4 py-10 sm:px-6">
      <div className="text-center">
        <span className="badge bg-saffron/10 text-saffron">
          <Sparkles className="h-3.5 w-3.5" />
          Live Demo
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Try BideshVerify in 30 seconds
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-ink-light">
          Run one of the seeded demo scenarios to see the full verification flow
          — from upload to risk result, evidence locker and family sharing.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {/* RED scenario */}
        <button
          onClick={() => runScenario('demo-red-qatar')}
          className="card group overflow-hidden p-0 text-left transition-all hover:border-danger/40 hover:shadow-card-hover"
        >
          <div className="flex items-center justify-between border-b border-border bg-danger/5 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger/10">
                <ShieldAlert className="h-5 w-5 text-danger" />
              </span>
              <div>
                <p className="font-semibold text-navy">High Risk — Qatar</p>
                <p className="text-xs text-ink-muted">Security Guard · QAR 700</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-ink-muted transition-transform group-hover:translate-x-0.5" />
          </div>
          <div className="space-y-2 p-5">
            <div className="flex items-center gap-2 text-sm text-danger">
              <AlertTriangle className="h-4 w-4" />
              Agency not found in available data
            </div>
            <div className="flex items-center gap-2 text-sm text-danger">
              <AlertTriangle className="h-4 w-4" />
              Salary/reference anomaly (−25)
            </div>
            <div className="flex items-center gap-2 text-sm text-warning">
              <AlertTriangle className="h-4 w-4" />
              Passport-retention clause detected
            </div>
            <div className="flex items-center gap-2 text-sm text-warning">
              <AlertTriangle className="h-4 w-4" />
              Missing information (−10)
            </div>
          </div>
        </button>

        {/* GREEN scenario */}
        <button
          onClick={() => runScenario('demo-green-uae')}
          className="card group overflow-hidden p-0 text-left transition-all hover:border-success/40 hover:shadow-card-hover"
        >
          <div className="flex items-center justify-between border-b border-border bg-success/5 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <ShieldCheck className="h-5 w-5 text-success" />
              </span>
              <div>
                <p className="font-semibold text-navy">Lower Risk — UAE</p>
                <p className="text-xs text-ink-muted">Driver · AED 2500</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-ink-muted transition-transform group-hover:translate-x-0.5" />
          </div>
          <div className="space-y-2 p-5">
            <div className="flex items-center gap-2 text-sm text-success">
              <ShieldCheck className="h-4 w-4" />
              Agency found in reference data
            </div>
            <div className="flex items-center gap-2 text-sm text-success">
              <ShieldCheck className="h-4 w-4" />
              Salary within reference range
            </div>
            <div className="flex items-center gap-2 text-sm text-success">
              <ShieldCheck className="h-4 w-4" />
              Complete offer information
            </div>
            <div className="flex items-center gap-2 text-sm text-success">
              <ShieldCheck className="h-4 w-4" />
              No concerning clauses detected
            </div>
          </div>
        </button>
      </div>

      <div className="card mt-8 border-saffron/20 bg-saffron/5 p-6">
        <h2 className="font-semibold text-navy">How the demo works</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink-light">
          <li>Click a demo scenario — it loads the offer details.</li>
          <li>The verification runs: agency, salary, contract, missing info, DoFE attempt.</li>
          <li>You'll see the trust score and every individual risk signal explained.</li>
          <li>Save to the Evidence Locker and share the report with family.</li>
        </ol>
        <p className="mt-4 text-xs text-ink-muted">
          Demo values are illustrative and clearly labelled as seeded data, not
          official government information.
        </p>
      </div>
    </div>
  )
}