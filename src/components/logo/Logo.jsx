import './logo.css'

function Logo({ size = 'lg', withTitle = true }) {
  const sizeClass = `logo-face-circle logo-size-${size}`

  return (
    <div className="logo-component">
      <div className={sizeClass}>
        <img src="/rtm.jpg" alt="RTMWave face logo" className="logo-face-image" />
      </div>
      {withTitle && (
        <h1 className={`logo-title logo-title-${size}`}>
          <span>RTM</span>WAVE
        </h1>
      )}
    </div>
  )
}

export default Logo