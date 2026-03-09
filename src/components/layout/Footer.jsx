import Logo from '../logo/Logo'
import './footer.css'

function Footer({ text = 'Built with love by Majedul Islam.' }) {
  return (
    <footer className="footer-section">
      <Logo size="xs" withTitle />
      <p>{text}</p>
    </footer>
  )
}

export default Footer