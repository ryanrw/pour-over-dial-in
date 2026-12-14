import { useState, type FormEvent } from 'react'
import { useI18n } from '../i18n'
import {
  BREW_STYLES,
  FLAVOR_NOTES,
  FLAWS,
  JAR_KEYS,
  LESS_KEYS,
  LIKINGS,
  MORE_KEYS,
  type BrewStyle,
  type DripInput,
  type Evaluation,
  type Jar,
  type Level,
} from '../types'
import { normalizeTime, numToStr, parseNum, round1, signed } from '../utils'
import { ChipPicker, Choice, Field, Segmented, TextArea } from './Fields'

/** Where a new note starts for each style: the last brew of that style. */
export type DripStarts = Partial<Record<BrewStyle, { draft: DripInput; adjustment: string }>>

interface Props {
  id: string
  initial: DripInput
  /** new notes only: switching hot/iced loads that style's last brew and its "next time try..." note */
  starts?: DripStarts
  /** # of another drip holding each style's best-of-bag star */
  otherStars: Partial<Record<BrewStyle, number>>
  /** whether this drip holds the star of its style */
  starred: boolean
  onSubmit: (input: DripInput, starred: boolean) => void
}

const calcWater = (dose: string, ratio: string): number | null => {
  const d = parseNum(dose)
  const r = parseNum(ratio)
  return d != null && r != null ? round1(d * r) : null
}

const JAR_VALUES: Jar[] = [-2, -1, 0, 1, 2]
const LEVEL_VALUES: Level[] = [0, 1, 2]

export function DripForm({ id, initial, starts, otherStars, starred: initialStarred, onSubmit }: Props) {
  const { t, en, lang } = useI18n()
  const [style, setStyle] = useState(initial.style)
  const [dose, setDose] = useState(numToStr(initial.dose))
  const [ratio, setRatio] = useState(numToStr(initial.ratio))
  const [water, setWater] = useState(numToStr(initial.water))
  // water follows dose × ratio until the user types their own value
  const [waterAuto, setWaterAuto] = useState(
    initial.water == null || initial.water === calcWater(numToStr(initial.dose), numToStr(initial.ratio)),
  )
  const [grind, setGrind] = useState(initial.grind)
  const [temp, setTemp] = useState(numToStr(initial.temp))
  const [recipe, setRecipe] = useState(initial.recipe)
  const [finishTime, setFinishTime] = useState(initial.finishTime)
  const [evaluation, setEvaluation] = useState<Evaluation>(initial.evaluation)
  // the star picked for each style, so switching style and back keeps the choice
  const [stars, setStars] = useState<Partial<Record<BrewStyle, boolean>>>({ [initial.style]: initialStarred })
  const starred = stars[style] ?? false
  const [comment, setComment] = useState(initial.comment)
  const [adjustment, setAdjustment] = useState(initial.adjustment)

  const previousAdjustment = starts?.[style]?.adjustment
  const sub = (text: string) => (lang === 'th' ? text : undefined)

  const changeStyle = (next: BrewStyle) => {
    if (next === style) return
    setStyle(next)
    // each style starts from its own latest recipe
    const draft = starts?.[next]?.draft
    if (!draft) return
    setDose(numToStr(draft.dose))
    setRatio(numToStr(draft.ratio))
    setWater(numToStr(draft.water))
    setWaterAuto(draft.water == null || draft.water === calcWater(numToStr(draft.dose), numToStr(draft.ratio)))
    setGrind(draft.grind)
    setTemp(numToStr(draft.temp))
    setRecipe(draft.recipe)
    setFinishTime(draft.finishTime)
  }

  const rate = <K extends keyof Evaluation>(key: K, value: Evaluation[K]) =>
    setEvaluation((e) => ({ ...e, [key]: value }))

  const styleName = t.style[style]
  const otherStar = otherStars[style]
  const starLabel = starred
    ? t.bestStarred(styleName)
    : otherStar
      ? t.bestMove(styleName, otherStar)
      : t.bestStar(styleName)

  const computed = calcWater(dose, ratio)

  const changeDoseOrRatio = (nextDose: string, nextRatio: string) => {
    setDose(nextDose)
    setRatio(nextRatio)
    if (waterAuto) setWater(numToStr(calcWater(nextDose, nextRatio)))
  }

  const changeWater = (value: string) => {
    setWater(value)
    setWaterAuto(false)
  }

  const resetWater = () => {
    setWater(numToStr(computed))
    setWaterAuto(true)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(
      {
        style,
        dose: parseNum(dose),
        ratio: parseNum(ratio),
        water: parseNum(water),
        grind: grind.trim(),
        temp: parseNum(temp),
        recipe: recipe.trim(),
        finishTime: normalizeTime(finishTime),
        evaluation,
        comment: comment.trim(),
        adjustment: adjustment.trim(),
      },
      starred,
    )
  }

  return (
    <form id={id} className="form-stack" onSubmit={submit}>
      <div className="field">
        <span className="field-label">{t.styleLabel}</span>
        <Segmented
          label={t.styleLabel}
          options={BREW_STYLES.map((s) => ({ value: s, label: t.style[s] }))}
          value={style}
          onChange={changeStyle}
        />
      </div>

      {previousAdjustment && (
        <div className="reminder">
          <span className="reminder-label">{t.lastTimeAdjust}</span>
          <p>{previousAdjustment}</p>
        </div>
      )}

      <div className="form-grid">
        <Field
          label={t.dose}
          value={dose}
          onChange={(v) => changeDoseOrRatio(v, ratio)}
          inputMode="decimal"
          suffix="g"
        />
        <Field
          label={t.ratio}
          value={ratio}
          onChange={(v) => changeDoseOrRatio(dose, v)}
          inputMode="decimal"
          prefix="1 :"
        />
        <Field
          label={t.water}
          value={water}
          onChange={changeWater}
          inputMode="decimal"
          suffix="g"
          hint={
            !waterAuto && computed != null && parseNum(water) !== computed ? (
              <button type="button" className="link-btn" onClick={resetWater}>
                {t.useComputedWater(computed)}
              </button>
            ) : null
          }
        />
        <Field
          label={t.grind}
          value={grind}
          onChange={setGrind}
          inputMode="decimal"
          placeholder={t.grindPlaceholder}
        />
        <Field
          label={t.temp}
          value={temp}
          onChange={setTemp}
          inputMode="decimal"
          suffix="°C"
        />
        <Field
          label={t.finishTime}
          value={finishTime}
          onChange={setFinishTime}
          onBlur={() => setFinishTime(normalizeTime(finishTime))}
          inputMode="numeric"
          placeholder="2:45"
        />
      </div>

      <TextArea
        label={t.recipe}
        value={recipe}
        onChange={setRecipe}
        placeholder={t.recipePlaceholder}
      />

      <section className="form-section">
        <h3>
          {t.balance} <small>{t.balanceHint}</small>
        </h3>
        {JAR_KEYS.map((key) => (
          <Choice
            key={key}
            label={t.scores[key]}
            sublabel={sub(en.scores[key])}
            options={JAR_VALUES.map((v) => ({ value: v, label: v === 0 ? t.justRight : signed(v) }))}
            value={evaluation[key]}
            onChange={(v) => rate(key, v)}
            ends={t.jarEnds[key]}
          />
        ))}
        {[
          { label: t.lessIsBetter, keys: LESS_KEYS },
          { label: t.moreIsBetter, keys: MORE_KEYS },
        ].map((group) => (
          <div key={group.label} className="choice-group">
            <p className="choice-group-label">{group.label}</p>
            {group.keys.map((key) => (
              <Choice
                key={key}
                label={t.scores[key]}
                sublabel={sub(en.scores[key])}
                options={LEVEL_VALUES.map((v) => ({ value: v, label: t.levels[key][v] }))}
                value={evaluation[key]}
                onChange={(v) => rate(key, v)}
                hint={key === 'aftertaste' ? t.aftertasteHint : undefined}
              />
            ))}
          </div>
        ))}
      </section>

      <section className="form-section">
        <h3>{t.likingTitle}</h3>
        <Choice
          className="liking"
          label={t.likingTitle}
          hideLabel
          options={LIKINGS.map((v) => ({ value: v, label: t.liking[v] }))}
          value={evaluation.liking}
          onChange={(v) => rate('liking', v)}
        />
        <button
          type="button"
          className={`star-btn ${starred ? 'on' : ''}`}
          aria-pressed={starred}
          onClick={() => setStars((s) => ({ ...s, [style]: !starred }))}
        >
          {starLabel}
        </button>
      </section>

      <section className="form-section">
        <h3>
          {t.notesTitle} <small>{t.notesHint}</small>
        </h3>
        <ChipPicker
          label={t.notesTitle}
          options={FLAVOR_NOTES.map((v) => ({ value: v, label: t.flavorNotes[v] }))}
          value={evaluation.notes}
          onChange={(v) => rate('notes', v)}
        />
        <h3>{t.flawsTitle}</h3>
        <ChipPicker
          label={t.flawsTitle}
          tone="flaw"
          options={FLAWS.map((v) => ({ value: v, label: t.flaws[v] }))}
          value={evaluation.flaws}
          onChange={(v) => rate('flaws', v)}
        />
      </section>

      <TextArea
        label={t.comment}
        value={comment}
        onChange={setComment}
        placeholder={t.commentPlaceholder}
      />
      <TextArea
        label={t.adjustment}
        value={adjustment}
        onChange={setAdjustment}
        placeholder={t.adjustmentPlaceholder}
      />
    </form>
  )
}
