import { useEffect, useRef, useState } from "react";
import { createPublicTestimonial, getPublicTestimonials } from "../../services/testimonialsPublicService";
import "../../styles/showcase.css";
import useToast from "../../hooks/useToast";
import BottomSheet from "../../components/ui/BottomSheet";

const INITIAL_FORM = {
  client_name: "", company_name: "", position: "", project_name: "", review: "", rating: 5,
  linkedin_url: "", website_url: "", consent_to_publish: false,
};

function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const touchStart = useRef(null);
  useEffect(() => {
    let active = true;
    getPublicTestimonials().then(data => {
      const list = Array.isArray(data?.testimonials) ? data.testimonials : Array.isArray(data) ? data : null;
      if (!list) throw new Error("Formato de testimonios no válido");
      if (active) setTestimonials(list.filter(t => t && t.consent_to_publish !== false && t.is_published !== false && t.is_approved !== false));
    }).catch(() => { if (active) setError("No fue posible cargar los testimonios."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);
  const count = testimonials.length;
  const currentIndex = count ? index % count : 0;
  const current = testimonials[currentIndex];
  const move = direction => { if (count > 1) setIndex(i => (i + direction + count) % count); };
  const openForm = () => setModalOpen(true);
  return <section id="testimonios" className="jd-showcase jd-reference-section" aria-labelledby="jd-reference-title">
    <div className="jd-showcase-container">
      <div className="jd-showcase-index"><span>09 / PROFESSIONAL REFERENCES</span><span>EXPERIENCIA</span></div>
      <header className="jd-showcase-header"><div><h2 id="jd-reference-title">La confianza se <span>construye.</span></h2><p>Experiencias de profesionales y empresas con las que he trabajado. Cada testimonio es revisado antes de publicarse.</p></div></header>
      {loading ? <div className="jd-showcase-skeleton" role="status">Cargando referencias…</div> : error ? <div className="jd-showcase-message" role="alert">{error}<button type="button" className="jd-showcase-button jd-showcase-outline" onClick={() => {setError("");setLoading(true);setAttempt(v=>v+1);}}>Reintentar</button></div> : current ? <div className="jd-reference-carousel" role="region" aria-label="Carrusel de referencias profesionales" aria-roledescription="carrusel">
        <div className="jd-reference-slide" onTouchStart={event => {const t=event.touches[0];touchStart.current=[t.clientX,t.clientY];}} onTouchCancel={() => {touchStart.current=null;}} onTouchEnd={event => {const start=touchStart.current;touchStart.current=null;if(!start)return;const t=event.changedTouches[0];const dx=t.clientX-start[0];const dy=t.clientY-start[1];if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);}}>
          <TestimonialCard key={current.id ?? currentIndex} testimonial={current} number={currentIndex+1}/>
        </div>
        <div className="jd-reference-controls"><span className="jd-showcase-counter" role="status">{String(currentIndex+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</span>{count>1 && <div className="jd-reference-arrows"><button type="button" aria-label="Testimonio anterior" onClick={()=>move(-1)}>←</button><button type="button" aria-label="Testimonio siguiente" onClick={()=>move(1)}>→</button></div>}</div>
      </div> : <div className="jd-showcase-message">Próximamente habrá testimonios publicados.</div>}
      <div className="jd-reference-cta"><div><h3>¿Hemos trabajado juntos?</h3><p>Comparte tu experiencia. El testimonio se publicará tras su revisión y aprobación.</p></div><button className="jd-showcase-button jd-showcase-primary" type="button" onClick={openForm}>Dejar testimonio <span aria-hidden="true">↗</span></button></div>
    </div>
    {modalOpen && <TestimonialFormModal onClose={()=>setModalOpen(false)}/>}
  </section>;
}

function TestimonialCard({testimonial,number}) {
  const rating=Number(testimonial.rating);
  return <article className="jd-reference-card"><div className="jd-reference-quote-head"><span className="jd-reference-quote-mark" aria-hidden="true">“</span><span className="jd-showcase-counter">REFERENCIA PROFESIONAL / {String(number).padStart(2,"0")}</span></div>
    {Number.isInteger(rating) && rating>=1 && rating<=5 && <div className="jd-reference-rating"><StarRating value={rating}/><span>{rating}/5</span></div>}
    <blockquote>“{testimonial.review}”</blockquote>
    <div className="jd-reference-author"><Avatar testimonial={testimonial}/><div className="jd-reference-identity"><strong>{testimonial.client_name}</strong><span>{buildClientLine(testimonial)}</span>{testimonial.project_name && <small>{testimonial.project_name}</small>}</div><div className="jd-reference-links">{isValidUrl(testimonial.linkedin_url) && <ExternalLink href={testimonial.linkedin_url}>LinkedIn</ExternalLink>}{isValidUrl(testimonial.website_url) && <ExternalLink href={testimonial.website_url}>Sitio web</ExternalLink>}</div></div>
  </article>;
}

function TestimonialFormModal({
  onClose,
}) {
  const [form, setForm] =
    useState({
      ...INITIAL_FORM,
    });

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  const { notify } = useToast();
  const sending = useRef(false);
  const scope = "testimonial";
  function closeForm() { if (!sending.current) onClose(); }

  const handleChange = (
    event
  ) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    if (sending.current) return;
    setError("");

    setForm((current) => ({
      ...current,

      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  const setRating = (
    rating
  ) => {
    if (sending.current) return;
    setForm((current) => ({
      ...current,
      rating,
    }));

    setError("");
  };

  const handleSubmit =
    async (event) => {
      event.preventDefault();
      if (sending.current || success) return;

      const validation =
        validateForm(form);

      if (validation) {
        setError(validation);
        notify({ type: "warning", title: "Revisa tu testimonio", message: validation, scope, announce: false });
        return;
      }

      try {
        sending.current = true;
        setSubmitting(true);
        setError("");

        const data = await createPublicTestimonial(buildPayload(form));
        if (data?.success === false) throw new Error(data.message || "Solicitud rechazada");
        setSuccess(true);
        notify({ type: "success", title: "Testimonio recibido", message: "Queda pendiente de revisión antes de publicarse.", scope, announce: false });
      } catch (error) {
        console.error(
          "Error enviando testimonio:",
          error
        );

        const message = error.response?.data?.message || "No fue posible enviar el testimonio. Intenta nuevamente.";
        setError(message);
        notify({ type: "error", title: "No se pudo enviar", message, scope, announce: false });
      } finally {
        sending.current = false;
        setSubmitting(false);
      }
    };

  return (
    <BottomSheet labelledBy="jd-reference-form-title" onClose={closeForm} busy={submitting} wide toastScope={scope}>
      <div className="jd-feedback-testimonial">
        <div
          className="
            sticky
            top-0
            z-20
            flex
            items-center
            justify-between
            border-b
            border-[var(--theme-border)]
            bg-[var(--theme-bg-elevated)]
            px-6
            py-5
            backdrop-blur
            sm:px-8
          "
        >
          <div>
            <p
              className="
                text-[10px]
                font-semibold
                uppercase
                tracking-[0.18em]
                theme-eyebrow
              "
            >
              Testimonios
            </p>

            <h3 id="jd-reference-form-title"
              className="
                mt-1
                text-xl
                font-semibold
                tracking-[-0.03em]
                theme-title
              "
            >
              {success
                ? "Testimonio recibido"
                : "Comparte tu experiencia"}
            </h3>
          </div>

          <button
            type="button"
            onClick={closeForm}
            disabled={submitting}
            className="
              flex
              h-10
              w-10
              items-center
              justify-center
              theme-icon-button
              rounded-xl
              transition
              disabled:opacity-40
            "
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        {success ? (
          <SuccessState
            onClose={closeForm}
          />
        ) : (
          <form
            onSubmit={
              handleSubmit
            }
            className="p-6 sm:p-8"
          >
            <div
              className="
                rounded-2xl
                border
                theme-card
                p-5
              "
            >
              <p
                className="
                  text-sm
                  font-medium
                  theme-title
                "
              >
                Tu testimonio no se
                publica automáticamente.
              </p>

              <p
                className="
                  mt-2
                  text-xs
                  leading-6
                  theme-muted
                "
              >
                Primero quedará
                pendiente de revisión.
                Una vez aprobado,
                aparecerá en esta
                sección del portafolio.
              </p>
            </div>

            {/* ==================================
                PERSONAL DATA
            ================================== */}

            <FormSectionTitle>
              Información
            </FormSectionTitle>

            <div
              className="
                mt-4
                grid
                gap-4
                sm:grid-cols-2
              "
            >
              <TextField
                label="Nombre"
                name="client_name"
                value={
                  form.client_name
                }
                onChange={
                  handleChange
                }
                placeholder="Tu nombre"
                maxLength={150}
                required
              />

              <TextField
                label="Empresa"
                name="company_name"
                value={
                  form.company_name
                }
                onChange={
                  handleChange
                }
                placeholder="Empresa (opcional)"
                maxLength={200}
              />

              <TextField
                label="Cargo"
                name="position"
                value={
                  form.position
                }
                onChange={
                  handleChange
                }
                placeholder="Cargo (opcional)"
                maxLength={200}
              />

              <TextField
                label="Proyecto / servicio"
                name="project_name"
                value={
                  form.project_name
                }
                onChange={
                  handleChange
                }
                placeholder="Proyecto o servicio"
                maxLength={200}
              />
            </div>

            {/* ==================================
                RATING
            ================================== */}

            <FormSectionTitle>
              Valoración
            </FormSectionTitle>

            <div
              className="
                mt-4
                rounded-xl
                border
                theme-card
                p-5
              "
            >
              <p
                className="
                  text-xs
                  theme-muted
                "
              >
                ¿Cómo evaluarías tu
                experiencia?
              </p>

              <div
                className="
                  mt-4
                  flex
                  flex-wrap
                  items-center
                  gap-2
                "
              >
                {[1, 2, 3, 4, 5].map(
                  (rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() =>
                        setRating(
                          rating
                        )
                      }
                      className="
                        flex
                        h-11
                        w-11
                        items-center
                        justify-center
                        rounded-xl
                        border
                        border-[var(--theme-border)]
                        bg-[var(--theme-bg-card)]
                        text-xl
                        transition
                        hover:border-[var(--theme-accent)]
                      "
                      aria-label={`${rating} estrellas`}
                      aria-pressed={Number(form.rating) === rating}
                    >
                      <span
                        className={
                          rating <=
                          Number(
                            form.rating
                          )
                            ? "theme-accent"
                            : "text-[var(--theme-border-strong)]"
                        }
                      >
                        ★
                      </span>
                    </button>
                  )
                )}

                <span
                  className="
                    ml-2
                    text-xs
                    theme-muted
                  "
                >
                  {form.rating}/5
                </span>
              </div>
            </div>

            {/* ==================================
                REVIEW
            ================================== */}

            <FormSectionTitle>
              Testimonio
            </FormSectionTitle>

            <div className="mt-4">
              <label
                htmlFor="testimonial-review"
                className="
                  mb-2
                  block
                  text-xs
                  font-medium
                  theme-text
                "
              >
                Cuéntame tu experiencia
              </label>

              <textarea
                id="testimonial-review"
                name="review"
                rows="7"
                value={form.review}
                onChange={
                  handleChange
                }
                required
                placeholder="¿Cómo fue trabajar conmigo? ¿Qué problema resolvimos? ¿Qué destacarías del proceso o resultado?"
                className="
                  w-full
                  resize-none
                  rounded-xl
                  border
                  theme-input
                  px-4
                  py-3.5
                  text-sm
                  leading-7
                "
              />

              <div
                className="
                  mt-2
                  flex
                  justify-end
                "
              >
                <span
                  className="
                    text-[10px]
                    theme-subtle
                  "
                >
                  {
                    form.review
                      .length
                  }{" "}
                  caracteres
                </span>
              </div>
            </div>

            {/* ==================================
                OPTIONAL LINKS
            ================================== */}

            <FormSectionTitle>
              Enlaces opcionales
            </FormSectionTitle>

            <div
              className="
                mt-4
                grid
                gap-4
                sm:grid-cols-2
              "
            >
              <TextField
                label="LinkedIn"
                name="linkedin_url"
                value={
                  form.linkedin_url
                }
                onChange={
                  handleChange
                }
                placeholder="https://linkedin.com/in/..."
              />

              <TextField
                label="Sitio web"
                name="website_url"
                value={
                  form.website_url
                }
                onChange={
                  handleChange
                }
                placeholder="https://..."
              />
            </div>

            {/* ==================================
                CONSENT
            ================================== */}

            <FormSectionTitle>
              Autorización
            </FormSectionTitle>

            <label
              className="
                mt-4
                flex
                cursor-pointer
                items-start
                gap-3
                rounded-xl
                border
                theme-card
                p-4
              "
            >
              <input
                type="checkbox"
                name="consent_to_publish"
                checked={
                  form.consent_to_publish
                }
                onChange={
                  handleChange
                }
                className="
                  mt-1
                  h-4
                  w-4
                  accent-[var(--theme-accent)]
                "
              />

              <span
                className="
                  text-xs
                  leading-6
                  theme-muted
                "
              >
                Autorizo que este
                testimonio, mi nombre y
                los datos profesionales
                que ingresé puedan ser
                publicados en este
                portafolio una vez
                revisados y aprobados.
              </span>
            </label>

            {/* ==================================
                ERROR
            ================================== */}

            {error && (
              <div role="alert"
                className="
                  mt-5
                  rounded-xl
                  border
                  border-[var(--theme-danger)]
                  bg-[var(--theme-danger-soft)]
                  px-4
                  py-3
                  text-sm
                  text-[var(--theme-danger)]
                "
              >
                {error}
              </div>
            )}

            {/* ==================================
                ACTIONS
            ================================== */}

            <div
              className="
                mt-7
                flex
                flex-col-reverse
                gap-3
                sm:flex-row
                sm:justify-end
              "
            >
              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="
                  rounded-xl
                  border
                  border-[var(--theme-border)]
                  px-5
                  py-3.5
                  text-sm
                  font-medium
                  theme-text
                  transition
                  hover:border-[var(--theme-border-strong)]
                  hover:theme-title
                  disabled:opacity-40
                "
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="
                  theme-btn-primary
                  rounded-xl
                  px-6
                  py-3.5
                  text-sm
                  font-semibold
                  transition
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                {submitting
                  ? "Enviando..."
                  : "Enviar testimonio"}
              </button>
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}

/* ============================================
   SUCCESS
============================================ */

function SuccessState({
  onClose,
}) {
  return (
    <div role="status"
      className="
        px-6
        py-14
        text-center
        sm:px-10
        sm:py-16
      "
    >
      <div
        className="
          mx-auto
          flex
          h-14
          w-14
          items-center
          justify-center
          rounded-2xl
          border
          border-[var(--theme-success)]
          bg-[var(--theme-success-soft)]
          text-xl
          text-[var(--theme-success)]
        "
      >
        ✓
      </div>

      <h4
        className="
          mt-7
          text-2xl
          font-semibold
          tracking-[-0.035em]
          theme-title
        "
      >
        Gracias por compartir tu
        experiencia.
      </h4>

      <p
        className="
          mx-auto
          mt-4
          max-w-md
          text-sm
          leading-7
          theme-text
        "
      >
        El testimonio fue enviado
        correctamente y quedó
        pendiente de revisión. No se
        mostrará públicamente hasta
        que sea aprobado.
      </p>

      <button
        type="button"
        onClick={onClose}
        className="
          mt-8
          theme-btn-primary
          rounded-xl
          px-6
          py-3.5
          text-sm
          font-semibold
          transition
        "
      >
        Cerrar
      </button>
    </div>
  );
}

/* ============================================
   EMPTY
============================================ */

function TextField({
  label,
  name,
  value,
  onChange,
  placeholder = "",
  maxLength,
  required = false,
}) {
  return (
    <div>
      <label
        htmlFor={`testimonial-${name}`}
        className="
          mb-2
          block
          text-xs
          font-medium
          theme-text
        "
      >
        {label}
      </label>

      <input
        id={`testimonial-${name}`}
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        className="
          w-full
          rounded-xl
          border
          theme-input
          px-4
          py-3.5
          text-sm
        "
      />
    </div>
  );
}

function FormSectionTitle({
  children,
}) {
  return (
    <p
      className="
        mt-8
        text-[10px]
        font-semibold
        uppercase
        tracking-[0.17em]
        theme-eyebrow
      "
    >
      {children}
    </p>
  );
}

function StarRating({
  value,
  compact = false,
}) {
  const rating =
    Number(value) || 0;

  return (
    <div
      className="
        flex
        items-center
        gap-1
      "
      aria-label={`${rating} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map(
        (star) => (
          <span
            key={star}
            className={`
              ${
                compact
                  ? "text-xs"
                  : "text-base"
              }

              ${
                star <= rating
                  ? "theme-accent"
                  : "text-[var(--theme-border-strong)]"
              }
            `}
          >
            ★
          </span>
        )
      )}
    </div>
  );
}

function Avatar({
  testimonial,
}) {
  if (testimonial.avatar_url) {
    return (
      <div
        className="
          h-10
          w-10
          shrink-0
          overflow-hidden
          rounded-xl
          border
          border-[var(--theme-border)]
          bg-[var(--theme-bg-secondary)]
        "
      >
        <img
          src={
            testimonial.avatar_url
          }
          alt=""
          className="
            h-full
            w-full
            object-cover
          "
        />
      </div>
    );
  }

  return (
    <div
      className="
        flex
        h-10
        w-10
        shrink-0
        items-center
        justify-center
        rounded-xl
        border
        border-[var(--theme-border)]
        bg-[var(--theme-bg-secondary)]
        text-[10px]
        font-semibold
        theme-muted
      "
    >
      {getInitials(
        testimonial.client_name
      )}
    </div>
  );
}

function ExternalLink({
  href,
  children,
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="
        rounded-lg
        border
        border-[var(--theme-border)]
        px-3
        py-2
        text-[10px]
        font-medium
        theme-link
        transition
        hover:border-[var(--theme-accent)]
      "
    >
      {children} ↗
    </a>
  );
}

function validateForm(form) {
  if (
    !form.client_name.trim()
  ) {
    return "El nombre es obligatorio.";
  }

  if (!form.review.trim()) {
    return "El testimonio es obligatorio.";
  }

  if (
    form.review.trim().length <
    20
  ) {
    return "Cuéntame un poco más sobre tu experiencia (mínimo 20 caracteres).";
  }

  const rating =
    Number(form.rating);

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return "La valoración debe estar entre 1 y 5 estrellas.";
  }

  if (
    form.linkedin_url &&
    !isValidUrl(
      form.linkedin_url
    )
  ) {
    return "La URL de LinkedIn no es válida.";
  }

  if (
    form.website_url &&
    !isValidUrl(
      form.website_url
    )
  ) {
    return "La URL del sitio web no es válida.";
  }

  if (
    !form.consent_to_publish
  ) {
    return "Debes autorizar la publicación del testimonio.";
  }

  return null;
}

function buildPayload(form) {
  return {
    client_name:
      form.client_name.trim(),

    company_name:
      nullable(
        form.company_name
      ),

    position:
      nullable(
        form.position
      ),

    project_name:
      nullable(
        form.project_name
      ),

    review:
      form.review.trim(),

    rating:
      Number(form.rating),

    linkedin_url:
      nullable(
        form.linkedin_url
      ),

    website_url:
      nullable(
        form.website_url
      ),

    consent_to_publish: true,
  };
}

function nullable(value) {
  const normalized =
    String(value || "").trim();

  return normalized || null;
}

function isValidUrl(value) {
  try {
    const url =
      new URL(value);

    return [
      "http:",
      "https:",
    ].includes(url.protocol);
  } catch {
    return false;
  }
}

function getInitials(value) {
  return String(value || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((item) =>
      item
        .charAt(0)
        .toUpperCase()
    )
    .join("");
}

function buildClientLine(
  testimonial
) {
  return [
    testimonial.position,
    testimonial.company_name,
  ]
    .filter(Boolean)
    .join(" · ") ||
    "Cliente";
}

export default TestimonialsSection;
