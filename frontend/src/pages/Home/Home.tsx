import React from 'react'
import './Home.css'

const Home: React.FC = () => {
  return (
    <div className="pt-28">
      <section id="home" className="min-h-[60vh] flex flex-col items-center justify-center">
        <h1 className="text-5xl font-bold mb-4 text-[#a78bfa]">Welcome Home</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          This is the Home section. Scroll down or use the navbar to see more.
        </p>
      </section>
      <section id="about" className="min-h-[60vh] flex flex-col items-center justify-center bg-[#1a1629] w-full">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">About Us</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          We are a company dedicated to making awesome stuff!
        </p>
      </section>
      <section id="services" className="min-h-[60vh] flex flex-col items-center justify-center">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">Our Services</h1>
        <ul className="text-lg text-gray-400 max-w-xl text-center list-disc list-inside">
          <li>Web Development</li>
          <li>UI/UX Design</li>
          <li>Consulting</li>
        </ul>
      </section>
      <section id="contact" className="min-h-[60vh] flex flex-col items-center justify-center bg-[#1a1629] w-full">
        <h1 className="text-4xl font-bold mb-4 text-[#a78bfa]">Contact</h1>
        <p className="text-lg text-gray-400 max-w-xl text-center">
          Email: info@company.com <br />
          Twitter:{' '}
          <a href="https://twitter.com/company" className="text-[#a78bfa] underline" target="_blank" rel="noopener noreferrer">
            company
          </a>{' '}
          <br />
          LinkedIn:{' '}
          <a href="https://linkedin.com/company/company" className="text-[#a78bfa] underline" target="_blank" rel="noopener noreferrer">
            company
          </a>
        </p>
      </section>
    </div>
  )
}

export default Home
