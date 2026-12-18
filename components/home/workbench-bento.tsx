import { Reveal } from "@web/components/reveal"
import { Section, SectionHeading } from "@web/components/section"
import { BentoGrid } from "@web/components/ui/bento-grid"
import type { CSSProperties } from "react"
import { DEMO_TASK } from "@web/content/demo-task"
import type { CommonCopy, ReconstructionCopy, WorkbenchCopy } from "@web/content/types"

interface WorkbenchBentoProps {
  /** One-based position on the page, rendered as the heading index tag. */
  index?: number
  copy: WorkbenchCopy
  common: CommonCopy
  reconstruction: ReconstructionCopy
}

/** Mono detail lines: the same task's real paths, tools and states. */
function Detail({ lines, tone = "muted" }: { lines: string[]; tone?: "muted" | "ink" }) {
  return (
    <ul className="mt-4 flex flex-col gap-1.5">
      {lines.map((line) => (
        <li
          key={line}
          className={`truncate font-mono text-[10px] ${tone === "ink" ? "text-ink" : "text-muted"}`}
        >
          {line}
        </li>
      ))}
    </ul>
  )
}

/**
 * "Everything the task needs, in one workbench." (spec §4.3)
 *
 * A gapless bento, not five feature cards: the panels share hairline borders so
 * they read as regions of one surface. That is the argument — these are not
 * separate products with a shared login.
 *
 * Every region shows a fragment of the *same* signature task, taken from the
 * shared fixture rather than written per panel, so the claim that they read and
 * write one working context is visible in the panels instead of only asserted
 * above them.
 *
 * The context path is drawn as a sequence, not a line: each region carries a
 * station dot, and its top rule lights in cyan one after another in the order
 * the task reaches them. A single rule across the grid's middle used to carry
 * this and ran straight through the text of the Knowledge and Plugins cells.
 * The path is decorative, the borders and the copy carry the meaning, so it is
 * hidden from assistive technology and described by one screen-reader
 * sentence instead.
 */

/** Per-region delay of the lighting sequence, in milliseconds. */
const STATION_STEP_MS = 180
export function WorkbenchBento({ copy, common, reconstruction, index }: WorkbenchBentoProps) {
  const [task, chat, artifact, workflow, knowledge, plugins] = copy.panels
  const { workbench, artifacts } = reconstruction
  const tools = DEMO_TASK.plan.map((step) => step.tool)

  const cell =
    "station-lit relative bg-surface p-6 md:p-8 flex flex-col min-h-40 lg:min-h-48 min-w-0"
  const label = "flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted"
  const body = "mt-4 text-sm leading-relaxed text-ink"
  const station = <span aria-hidden className="size-1 shrink-0 rounded-full bg-action" />
  /** The order the task reaches each region: chat, task, workflow, knowledge, plugins, artifact. */
  const at = (order: number) =>
    ({ "--station-delay": `${order * STATION_STEP_MS}ms` }) as CSSProperties

  return (
    <Section id="workbench" tone="paper">
      <SectionHeading
        artwork="workbench"
        index={index}
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
      />

      <Reveal className="mt-14">
        <div className="relative border-y border-hairline">
          <span className="sr-only">{common.contextPathLabel}</span>

          <BentoGrid className="lg:grid-cols-4">
            <div className={cell} style={at(0)}>
              <p className={label}>
                {station}
                {chat.label}
              </p>
              <p className={body}>{chat.body}</p>
              <Detail
                lines={[`${workbench.youLabel} · ${workbench.agentLabel}`, DEMO_TASK.repository]}
              />
            </div>

            {/* The hub. On `paper` rather than `surface` so the region the others
             * feed reads as the centre without a shadow or a border of its own. */}
            <div className={`${cell} bg-paper lg:col-span-2 lg:row-span-2`} style={at(1)}>
              <p className={label}>
                {station}
                {task.label}
              </p>
              <p className="mt-4 text-base leading-relaxed text-ink lg:text-lg">{task.body}</p>
              <ul className="mt-6 flex flex-col gap-2 border-t border-hairline pt-5">
                {DEMO_TASK.plan.map((step) => {
                  const item = artifacts.plan.items[step.key]
                  return (
                    <li key={step.key} className="flex items-baseline gap-3">
                      <span className="w-20 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted">
                        {artifacts.plan.stateLabels[item.state]}
                      </span>
                      {/* Wraps rather than truncating: on a phone the hub is one
                       * column wide and every step lost its second half. */}
                      <span className="min-w-0 flex-1 text-sm leading-snug text-ink">
                        {item.text}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className={cell} style={at(2)}>
              <p className={label}>
                {station}
                {workflow.label}
              </p>
              <p className={body}>{workflow.body}</p>
              <Detail lines={[tools.join(" → ")]} />
            </div>

            <div className={cell} style={at(3)}>
              <p className={label}>
                {station}
                {knowledge.label}
              </p>
              <p className={body}>{knowledge.body}</p>
              <Detail lines={DEMO_TASK.files.map((file) => file.path)} />
            </div>

            <div className={cell} style={at(4)}>
              <p className={label}>
                {station}
                {plugins.label}
              </p>
              <p className={body}>{plugins.body}</p>
              <Detail lines={[DEMO_TASK.approval.command, DEMO_TASK.test.command]} />
            </div>

            {/* The full-width close of the grid. On its own the claim left
             * three quarters of the row empty, so the cell shows what the task
             * produced: the same launch notes the signature section ends on. */}
            <div
              className={`${cell} lg:col-span-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-10`}
              style={at(5)}
            >
              <div>
                <p className={label}>
                  {station}
                  {artifact.label}
                </p>
                <p className={body}>{artifact.body}</p>
                <Detail
                  tone="ink"
                  lines={[`${DEMO_TASK.artifact.file} · ${DEMO_TASK.artifact.version}`]}
                />
              </div>
              <dl className="mt-6 grid gap-5 border-t border-hairline pt-5 sm:grid-cols-2 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                {artifacts.artifact.sections.map((section) => (
                  <div key={section.title} className="min-w-0">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-muted">
                      {section.title}
                    </dt>
                    {section.items.map((item) => (
                      <dd key={item} className="mt-2 text-sm leading-relaxed text-ink">
                        {item}
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
            </div>
          </BentoGrid>
        </div>
      </Reveal>
    </Section>
  )
}
