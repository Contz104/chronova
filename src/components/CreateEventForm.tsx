import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ImagePlus,
  Info,
  Palette,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { useSyncedNow } from '../hooks/useCountdown'
import {
  DEFAULT_THEME_COLOR,
  THEME_COLOR_PRESETS,
  type CountdownEvent,
  type CountdownEventInput,
} from '../types/countdown'
import { processEventImage } from '../utils/image'
import {
  formatTargetDateTime,
  getLocalTimezoneName,
  getRelativeFutureDateTime,
  hexToRgba,
  parseLocalTargetTimestamp,
} from '../utils/time'
import { CountdownTimer } from './CountdownTimer'

interface CreateEventFormProps {
  mode: 'create' | 'edit'
  initialEvent?: CountdownEvent | null
  onSubmit: (data: CountdownEventInput) => void
  onCancel: () => void
}

interface FormErrors {
  title?: string
  description?: string
  targetDate?: string
  targetTime?: string
  image?: string
}

export function CreateEventForm({
  mode,
  initialEvent,
  onSubmit,
  onCancel,
}: CreateEventFormProps) {
  const defaultFuture = useMemo(() => getRelativeFutureDateTime(7, 20, 0), [])

  const [title, setTitle] = useState(initialEvent?.title ?? '')
  const [description, setDescription] = useState(initialEvent?.description ?? '')
  const [targetDate, setTargetDate] = useState(
    initialEvent?.targetDate ?? defaultFuture.targetDate,
  )
  const [targetTime, setTargetTime] = useState(
    initialEvent?.targetTime ?? defaultFuture.targetTime,
  )
  const [imageUrl, setImageUrl] = useState<string | undefined>(initialEvent?.imageUrl)
  const [themeColor, setThemeColor] = useState(
    initialEvent?.themeColor ?? DEFAULT_THEME_COLOR,
  )

  const [errors, setErrors] = useState<FormErrors>({})
  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const timezone = getLocalTimezoneName()
  const nowMs = useSyncedNow()

  const isSelectedDateInPast = useMemo(() => {
    if (!targetDate || !targetTime) return false
    const ts = parseLocalTargetTimestamp(targetDate, targetTime)
    return !Number.isNaN(ts) && ts <= nowMs
  }, [targetDate, targetTime, nowMs])

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      next.title = 'Please enter an event title.'
    } else if (trimmedTitle.length < 2) {
      next.title = 'Event title must be at least 2 characters.'
    } else if (trimmedTitle.length > 80) {
      next.title = 'Event title cannot exceed 80 characters.'
    }

    if (description.trim().length > 500) {
      next.description = 'Description cannot exceed 500 characters.'
    }

    if (!targetDate) {
      next.targetDate = 'Please select a target date.'
    }

    if (!targetTime) {
      next.targetTime = 'Please select a target time.'
    }

    if (targetDate && targetTime) {
      const ts = parseLocalTargetTimestamp(targetDate, targetTime)
      if (Number.isNaN(ts)) {
        next.targetDate = 'Please choose a valid date and time.'
      }
    }

    return next
  }

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return
    setErrors((prev) => ({ ...prev, image: undefined }))
    setIsProcessingImage(true)
    try {
      const processed = await processEventImage(file)
      setImageUrl(processed)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process image.'
      setErrors((prev) => ({ ...prev, image: msg }))
    } finally {
      setIsProcessingImage(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleImageFile(e.target.files?.[0])
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    void handleImageFile(e.dataTransfer.files?.[0])
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      targetDate,
      targetTime,
      imageUrl,
      themeColor,
    })
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Back Button & Page Title */}
      <div className="mb-8">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#A79BBF] transition hover:border-[#8B5CF6]/45 hover:text-[#F5F3FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <h1
          className="mt-5 text-3xl font-bold tracking-tight text-[#F5F3FA] sm:text-4xl"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {mode === 'edit' ? 'Edit Countdown' : 'Create a New Countdown'}
        </h1>
        <p className="mt-2 text-sm text-[#A79BBF]">
          {mode === 'edit'
            ? 'Update your event details, timing, artwork, or mystic theme color.'
            : 'Configure your event details below. The live timer starts automatically using your local timezone.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7"
        >
          <div className="space-y-6">
            {/* 1. Event Title */}
            <div>
              <label
                htmlFor="event-title"
                className="mb-2 flex items-center justify-between text-sm font-medium text-[#F5F3FA]"
              >
                <span>
                  Event Title <span className="text-[#8B5CF6]">*</span>
                </span>
                <span className="text-xs text-[#A79BBF]">{title.length}/80</span>
              </label>
              <input
                id="event-title"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }))
                }}
                placeholder="e.g., Arcane Festival Launch, Graduation Day, Tokyo Trip"
                className={`w-full rounded-xl border bg-[#0B0B0B]/80 px-4 py-3 text-sm text-[#F5F3FA] placeholder-[#A79BBF]/50 outline-none transition ${
                  errors.title
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/12 focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.18)]'
                }`}
              />
              {errors.title && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.title}
                </p>
              )}
            </div>

            {/* 2. Event Description */}
            <div>
              <label
                htmlFor="event-description"
                className="mb-2 flex items-center justify-between text-sm font-medium text-[#F5F3FA]"
              >
                <span>Event Description</span>
                <span className="text-xs text-[#A79BBF]">{description.length}/500</span>
              </label>
              <textarea
                id="event-description"
                rows={4}
                maxLength={500}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  if (errors.description)
                    setErrors((p) => ({ ...p, description: undefined }))
                }}
                placeholder="Describe what the event is about or what will happen when the countdown reaches zero..."
                className={`w-full resize-none rounded-xl border bg-[#0B0B0B]/80 px-4 py-3 text-sm leading-relaxed text-[#F5F3FA] placeholder-[#A79BBF]/50 outline-none transition ${
                  errors.description
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/12 focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.18)]'
                }`}
              />
              {errors.description && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.description}
                </p>
              )}
            </div>

            {/* 3 & 4. Target Date & Target Time */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="target-date"
                  className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#F5F3FA]"
                >
                  <Calendar className="h-4 w-4 text-[#8B5CF6]" />
                  Target Date <span className="text-[#8B5CF6]">*</span>
                </label>
                <input
                  id="target-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value)
                    if (errors.targetDate)
                      setErrors((p) => ({ ...p, targetDate: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#0B0B0B]/80 px-4 py-3 text-sm text-[#F5F3FA] outline-none transition ${
                    errors.targetDate
                      ? 'border-rose-500/70 focus:border-rose-400'
                      : 'border-white/12 focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.18)]'
                  }`}
                />
                {errors.targetDate && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.targetDate}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="target-time"
                  className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#F5F3FA]"
                >
                  <Clock className="h-4 w-4 text-[#8B5CF6]" />
                  Target Time <span className="text-[#8B5CF6]">*</span>
                </label>
                <input
                  id="target-time"
                  type="time"
                  value={targetTime}
                  onChange={(e) => {
                    setTargetTime(e.target.value)
                    if (errors.targetTime)
                      setErrors((p) => ({ ...p, targetTime: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#0B0B0B]/80 px-4 py-3 text-sm text-[#F5F3FA] outline-none transition ${
                    errors.targetTime
                      ? 'border-rose-500/70 focus:border-rose-400'
                      : 'border-white/12 focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.18)]'
                  }`}
                />
                {errors.targetTime && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.targetTime}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#A79BBF]">
              <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#8B5CF6]" />
              <span>
                Calculated in your local timezone (<strong className="text-[#DDD6FE]">{timezone}</strong>).
                {isSelectedDateInPast && (
                  <span className="ml-1 text-amber-300">
                    The selected time is in the past and will display &ldquo;Event Has Started!&rdquo;.
                  </span>
                )}
              </span>
            </div>

            {/* 5. Optional Event Image */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#F5F3FA]">
                <ImagePlus className="h-4 w-4 text-[#8B5CF6]" />
                Event Image <span className="text-xs font-normal text-[#A79BBF]">(Optional)</span>
              </label>

              {imageUrl ? (
                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0B0B0B]">
                  <img
                    src={imageUrl}
                    alt="Event upload preview"
                    className="h-48 w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-medium text-[#F5F3FA] backdrop-blur-md transition hover:bg-white/15"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageUrl(undefined)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200 backdrop-blur-md transition hover:bg-rose-500/35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition ${
                    isDragging
                      ? 'border-[#8B5CF6] bg-[#30105E]/35'
                      : 'border-white/15 bg-[#0B0B0B]/60 hover:border-[#8B5CF6]/55 hover:bg-[#190B2E]/50'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#30105E]/40 text-[#8B5CF6]">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-[#F5F3FA]">
                    {isProcessingImage
                      ? 'Optimizing image...'
                      : 'Click to upload or drag & drop'}
                  </p>
                  <p className="mt-1 text-xs text-[#A79BBF]">
                    PNG, JPG, WebP, or GIF up to 10 MB
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload event image"
              />

              {errors.image && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.image}
                </p>
              )}
            </div>

            {/* 6. Theme Color */}
            <div>
              <label className="mb-2.5 flex items-center justify-between text-sm font-medium text-[#F5F3FA]">
                <span className="inline-flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-[#8B5CF6]" />
                  Theme Accent Color
                </span>
                <span
                  className="rounded-md border border-white/10 bg-[#0B0B0B]/80 px-2 py-0.5 text-xs uppercase text-[#DDD6FE]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {themeColor}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5">
                {THEME_COLOR_PRESETS.map((preset) => {
                  const selected =
                    themeColor.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setThemeColor(preset.hex)}
                      title={preset.name}
                      aria-label={`Select ${preset.name} theme color`}
                      className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition duration-200 hover:scale-105 ${
                        selected
                          ? 'scale-105 border-white ring-2 ring-white/40'
                          : 'border-white/15'
                      }`}
                      style={{
                        backgroundColor: preset.hex,
                        boxShadow: selected ? `0 0 18px ${preset.hex}` : undefined,
                      }}
                    >
                      {selected && <Check className="h-4 w-4 text-white drop-shadow" />}
                    </button>
                  )
                })}

                {/* Custom Color Picker */}
                <label
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0B0B0B]/80 px-3 py-2 text-xs font-medium text-[#DDD6FE] transition hover:border-[#8B5CF6]/60"
                  title="Pick any custom color"
                >
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    aria-label="Custom theme accent color"
                  />
                  <span>Custom</span>
                </label>
              </div>
            </div>

            {/* Submit & Cancel Buttons */}
            <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-white/12 bg-white/5 px-5 py-3 text-sm font-medium text-[#F5F3FA] transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProcessingImage}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#30105E] via-[#6D28D9] to-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.45)] transition hover:brightness-110 disabled:opacity-60"
              >
                {mode === 'edit' ? (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Create Countdown
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Live Preview Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase text-[#A79BBF]">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: themeColor,
                  boxShadow: `0 0 10px ${themeColor}`,
                }}
              />
              Live Preview
            </div>

            <div
              className="glass-panel overflow-hidden rounded-3xl p-5"
              style={{ borderColor: hexToRgba(themeColor, 0.32) }}
            >
              {imageUrl && (
                <div className="mb-4 overflow-hidden rounded-2xl border border-white/10">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="h-40 w-full object-cover"
                  />
                </div>
              )}

              <h2
                className="truncate text-xl font-bold text-[#F5F3FA]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title.trim() || 'Your Event Title'}
              </h2>

              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A79BBF]">
                {description.trim() ||
                  'Your event description will appear here alongside your live countdown.'}
              </p>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-[#DDD6FE]">
                <Calendar className="h-3.5 w-3.5" style={{ color: themeColor }} />
                <span>
                  {targetDate && targetTime
                    ? formatTargetDateTime(targetDate, targetTime)
                    : 'Select date & time'}
                </span>
              </div>

              <div className="mt-5">
                <CountdownTimer
                  targetDate={targetDate}
                  targetTime={targetTime}
                  themeColor={themeColor}
                  size="md"
                  showStartedTimestamp={false}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}
