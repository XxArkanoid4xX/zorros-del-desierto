import { useRef, useState } from 'react'
import { ArrowRight, Compass, Layers, LocateFixed, Route } from './icons'
import Play from 'lucide-react/icons/play'
import './visitor-content.css'

const media = '/presentacion/'
const videoUrl = media + 'zorros-del-desierto.mp4'
const steps = [
  {
    title: 'Explora el estadio',
    icon: Compass,
    image: 'explora',
    alt: 'Vista orbital del estadio con la cancha y las cuatro tribunas rotuladas',
    instruction: (
      <>
        Arrastra para girar. Acércate con la rueda, con dos dedos o con los botones + y −. Pulsa{' '}
        <strong>Vista aérea</strong> para ver el recinto desde arriba.
      </>
    ),
  },
  {
    title: 'Descubre sus sectores',
    icon: Layers,
    image: 'sectores',
    alt: 'Tribuna Pacífico seleccionada con sus filas y butacas en 3D',
    instruction: (
      <>
        Elige <strong>Pacífico, Andes, Norte o Sur</strong> en el plano, el modelo o las tarjetas. Usa los
        controles de bloque y fila para explorar sus butacas.
      </>
    ),
  },
  {
    title: 'Encuentra tu ubicación',
    icon: LocateFixed,
    image: 'asiento',
    alt: 'Localidad P-2-1 resaltada en el modelo junto a su ficha en el buscador',
    instruction: (
      <>
        Abre <strong>Encuentra tu asiento</strong> e ingresa sector, fila y número, o un código como
        P-2-1. Pulsa <strong>Localizar asiento</strong> y luego <strong>Ver desde mi asiento</strong>{' '}
        para observar la cancha. Al visitar una segunda localidad, puedes alternar entre ambas vistas.
      </>
    ),
  },
  {
    title: 'Orienta tu recorrido',
    icon: Route,
    image: 'recorrido',
    alt: 'Ingreso Pacífico y recorrido modelado con la lista de tramos al costado',
    instruction: (
      <>
        Con una butaca localizada, abre <strong>Cómo llegar a mi asiento</strong>. Puedes cambiar
        el punto de partida y pulsar un tramo para seguir el recorrido paso a paso.
      </>
    ),
  },
]

export function VisitorLinks() {
  return (
    <nav className="visitor-links" aria-label="Contenido del estadio">
      <a href="#guia">Guía de uso</a>
      <a href="#presentacion">Ver video</a>
    </nav>
  )
}

function PresentationVideo() {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)

  function play() {
    const player = video.current
    if (!player) return
    player.focus({ preventScroll: true })
    void player.play().catch(() => {
      // Native controls remain available if the browser declines the play request.
      setStarted(true)
    })
  }

  return (
    <>
      <div className="film-player">
        <video
          ref={video}
          width={1080}
          height={1920}
          controls
          playsInline
          preload="none"
          poster={media + 'portada.webp'}
          aria-label="El estadio, desde una nueva perspectiva. Video del Estadio Zorros del Desierto"
          onPlay={() => setStarted(true)}
          onError={() => setFailed(true)}
          src={videoUrl}
        >
          <a href={videoUrl}>Abrir video en formato MP4</a>
        </video>
        {!started && !failed && (
          <button className="film-play" type="button" onClick={play} aria-label="Reproducir video">
            <Play size={29} aria-hidden="true" />
          </button>
        )}
      </div>
      {failed && (
        <p className="film-message" role="status">
          El reproductor no pudo cargar el video. <a href={videoUrl}>Abrir el archivo MP4</a>
        </p>
      )}
    </>
  )
}

export default function VisitorContent() {
  return (
    <>
      <section className="visitor-guide" id="guia" aria-labelledby="titulo-guia" tabIndex={-1}>
        <div className="visitor-shell">
          <div className="visitor-heading">
            <h2 id="titulo-guia">Tu experiencia, paso a paso</h2>
            <p>Explora el estadio en 3D, encuentra tu butaca y consulta el recorrido hasta ella.</p>
          </div>
          <ol className="visitor-steps">
            {steps.map(({ icon: Icon, title, image, alt, instruction }, index) => (
              <li className="visitor-step" key={image}>
                <img
                  src={media + image + '.webp'}
                  width={960}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  alt={alt}
                />
                <div className="visitor-step-copy">
                  <div className="visitor-step-marker">
                    <Icon size={20} aria-hidden="true" />
                    <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{instruction}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="visitor-note">
            La numeración y la disponibilidad de las butacas son simuladas. Los recorridos son
            orientativos y los accesos habilitados dependen de cada evento.
          </p>
        </div>
      </section>
      <section
        className="visitor-film"
        id="presentacion"
        aria-labelledby="titulo-presentacion"
        tabIndex={-1}
      >
        <div className="visitor-shell">
          <div className="visitor-heading">
            <h2 id="titulo-presentacion">Conoce el estadio desde una nueva perspectiva</h2>
            <p>
              Explora el modelo 3D de Calama, localiza una butaca y conoce el recorrido
              orientativo desde el ingreso hasta tu localidad.
            </p>
          </div>
          <div className="film-content">
            <PresentationVideo />
          </div>
        </div>
      </section>
      <footer className="visitor-footer">
        <div className="visitor-shell">
          <p>
            <strong>Zorros del Desierto 3D</strong>
            <span>Estadio Municipal · Calama, Chile</span>
          </p>
          <a href="#explorar">
            Volver al visor 3D <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      </footer>
    </>
  )
}
