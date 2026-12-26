"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Github,
  Mail,
  Linkedin
} from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import HeadlineBall, { Letters } from "../components/HeadlineBall";
import LiveInterviewDemo from "../components/LiveInterviewDemo";

const HIGHLIGHTS = [
  "Live video interviews",
  "Shared code editor",
  "AI mock interviews",
  "Python, Java and C++",
  "Hints when you are stuck",
  "LeetCode and Codeforces stats",
];

function HomePage() {
  const tracks = [
    { id: "01", name: "AI Mock Interviews", desc: "Choose a topic, a difficulty and up to 10 questions. Answer by voice or text, with your camera on if you like.", active: false },
    { id: "02", name: "Live Video Interviews", desc: "Meet in a private room with video, chat and one shared code editor. Invite the other person by email or with a room code.", active: false },
    { id: "03", name: "Instant AI Feedback", desc: "Get a score, your strengths and feedback on every single answer as soon as you finish a mock interview.", active: true },
    { id: "04", name: "Your Progress", desc: "Look back at your past interview reports, and see your LeetCode and Codeforces statistics on one page.", active: false },
  ];

  const statsItems = [
    { 
      title: "Practice Together", 
      desc: "Interview a friend, or let them interview you. You both see every change in the code as it is typed.", 
      img: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&ixlib=rb-4.0.3" 
    },
    { 
      title: "Run Real Code", 
      desc: "Write Python, Java or C++ in the browser. Your code runs in its own sandbox, and the output is checked for you.", 
      img: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&auto=format&fit=crop&ixlib=rb-4.0.3" 
    },
    { 
      title: "Help When You Are Stuck", 
      desc: "Hints that point you in the right direction, explanations of your mistakes, and a video for each problem.", 
      img: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&ixlib=rb-4.0.3" 
    },
    { 
      title: "Learn From Every Interview", 
      desc: "Your mock interview reports show what went well and what to work on before the real one.", 
      img: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=800&auto=format&fit=crop&ixlib=rb-4.0.3" 
    }
  ];

  return (
    <div className="min-h-screen bg-cream">
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 bg-cream/80 backdrop-blur-md px-4 sm:px-6 lg:px-10 h-18 flex items-center border-b border-black/5">
        <div className="w-full flex items-center justify-between">
          <Link href="/" className="flex items-center gap-4 group">
            <div className="size-10 bg-primary rounded-full flex items-center justify-center border border-white/20 overflow-hidden">
              <img src="/logo.png" alt="IntelliView Logo" className="size-6 object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black text-primary font-serif tracking-tighter uppercase leading-none">INTELLIVIEW</span>
              <div className="w-full h-[1px] bg-primary mt-1 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500"></div>
            </div>
          </Link>

          <div className="flex items-center gap-12">
            <SignInButton mode="modal">
              <a href="#" className="text-[10px] font-bold tracking-[0.2em] uppercase border-b border-black/40 pb-1">Get Started</a>
            </SignInButton>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative min-h-screen flex flex-col lg:flex-row overflow-hidden">
        <div className="w-full lg:w-[60%] bg-primary p-8 lg:p-20 flex flex-col justify-between relative text-cream pt-24 lg:pt-24">
          <div className="space-y-12">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="h-[1px] w-12 bg-white/40"></div>
                <div className="text-[10px] font-bold tracking-[0.3em] uppercase opacity-80">
                  Where Interviews meet Execution
                </div>
              </div>
              <div className="text-[10px] font-bold tracking-[0.2em] uppercase opacity-80 text-right leading-relaxed">
                Live Interviews<br />& AI-Powered<br />Practice
              </div>
            </div>
            
            <h1
              aria-label="Code live. Think aloud. With confidence."
              className="relative font-serif tracking-tighter"
              style={{
                fontSize: 'clamp(2.75rem, 6vw, 8rem)',
                lineHeight: 1.05,
                fontWeight: 400,
                color: '#fff',
                width: 'fit-content',
                padding: '1vw 0',
                maxWidth: '100%',
              }}
            >
              <HeadlineBall />
              <div data-line className="hero-rise" style={{ whiteSpace: 'nowrap' }}>
                <span style={{ color: '#d4af37' }}><Letters>Code</Letters></span><span style={{ color: '#fff' }}><Letters>{" live."}</Letters></span>
              </div>
              <div data-line className="hero-rise" style={{ whiteSpace: 'nowrap', animationDelay: '0.15s' }}>
                <span style={{ color: '#d4af37' }}><Letters>Think</Letters></span><span style={{ color: '#fff' }}><Letters>{" aloud."}</Letters></span>
              </div>
              <div data-line className="hero-rise" style={{ whiteSpace: 'nowrap', display: 'inline-block', position: 'relative', animationDelay: '0.3s' }}>
                <span style={{ color: '#fff' }}><Letters>{"with "}</Letters></span>
                <span style={{ color: '#d4af37' }}><Letters>Confidence</Letters></span>
                <span data-ball-target style={{
                  position: 'absolute',
                  right: '-3vw',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '3vw',
                  height: '3vw',
                  borderRadius: '9999px',
                  border: '1px solid rgba(255,255,255,0.3)',
                }}>
                  <span className="hero-symbol" style={{
                    width: '1.5vw',
                    height: '1.5vw',
                    border: '2px solid rgba(255,255,255,0.6)',
                    borderRadius: '0.25vw',
                    transform: 'rotate(45deg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <span style={{
                      width: '0.5vw',
                      height: '0.5vw',
                      background: '#d4af37',
                      borderRadius: '9999px',
                      display: 'inline-block',
                    }}></span>
                  </span>
                </span>
              </div>
            </h1>

            <div className="hero-rise max-w-3xl space-y-4" style={{ animationDelay: '0.45s' }}>
              <p className="text-2xl opacity-85 leading-relaxed text-left">
                Turn interviews into a skill, not a gamble.<br />
                Practice real-world coding interviews with live editors,<br />
                structured problems, and AI-powered feedback that helps<br />
                you think clearly, explain better, and perform under pressure.
              </p>
            </div>
          </div>

          <div className="pt-12 flex items-center gap-8">
            <button 
              onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
              className="size-16 rounded-full border border-white/20 flex items-center justify-center group cursor-pointer hover:bg-white/10 transition-all"
            >
              <ArrowDown className="hero-arrow size-5" />
            </button>
            <div className="text-[10px] font-bold tracking-[0.3em] uppercase opacity-75">
              Scroll to Explore
            </div>
          </div>
        </div>

        <div className="w-full lg:w-[40%] relative overflow-hidden bg-slate-900">
          <img 
            src="https://plus.unsplash.com/premium_photo-1661762742902-11e0bbc0b863?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" 
            alt="Professional woman holding laptop premium Unsplash" 
            className="w-full h-full object-cover grayscale brightness-75 contrast-125 hover:scale-105 transition-transform duration-[3s] ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
          {/* on large screens it ends at the edge of the window, because this section can be taller than that */}
          <div className="absolute inset-x-4 bottom-4 sm:inset-x-8 sm:bottom-8 lg:bottom-auto lg:top-[calc(100svh-2rem)] lg:-translate-y-full max-w-lg mx-auto">
            <LiveInterviewDemo />
          </div>
        </div>
      </section>

      {/* MOVING STRIP: two copies, so that it can repeat without a gap */}
      <div className="marquee overflow-hidden border-b border-black/5 py-6">
        <div className="marquee-track flex w-max">
          {[false, true].map((isCopy) => (
            <ul key={String(isCopy)} aria-hidden={isCopy} className="flex shrink-0 items-center">
              {HIGHLIGHTS.map((text) => (
                <li key={text} className="flex items-center font-serif text-xl text-primary whitespace-nowrap">
                  {text}
                  <span className="mx-8 size-2 rotate-45 border border-secondary" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {/* QUOTE SECTION */}
      <div className="reveal w-full flex flex-col items-center justify-center my-12">
        <div className="w-full flex items-center justify-center">
          <div className="flex-grow h-px bg-secondary/40 mx-4" />
          <span className="text-xl md:text-2xl font-serif italic text-secondary-dark text-center px-2" style={{fontStyle: 'italic', fontWeight: 400}}>
            Interviews aren&apos;t about knowing everything.<br />They&apos;re about <span className="font-semibold">showing how you think.</span>
          </span>
          <div className="flex-grow h-px bg-secondary/40 mx-4" />
        </div>
      </div>

      {/* MISSION SECTION */}
      <section className="py-24 px-6 border-b border-black/5 bg-cream">
        <div className="max-w-[1400px] mx-auto grid md:grid-cols-2 gap-24">
          <div className="reveal space-y-6">
            <h4 className="text-[10px] font-bold tracking-[0.4em] uppercase text-primary border-b border-primary/20 inline-block pb-2">Our Mission</h4>
            <p className="text-2xl font-serif text-black/70 leading-relaxed font-light">
              To provide elite, tailored interview preparation solutions with surgical technical precision and unwavering professional integrity.
            </p>
          </div>
          <div className="reveal space-y-6">
            <h4 className="text-[10px] font-bold tracking-[0.4em] uppercase text-primary border-b border-primary/20 inline-block pb-2">Our Promise</h4>
            <p className="text-2xl font-serif text-black/70 leading-relaxed font-light">
              To protect your professional standards and champion your technical evolution at every turn of your engineering journey.
            </p>
          </div>
        </div>
      </section>

      {/* ARCHITECTURAL WORKSPACE */}
      <section className="w-full h-[70vh] relative overflow-hidden group">
        <img 
          src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2000&auto=format&fit=crop" 
          alt="Architectural Workspace" 
          className="parallax w-full h-[120%] object-cover grayscale brightness-40 group-hover:scale-110 transition-transform duration-[5s]"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-8">
          <div className="reveal text-center space-y-2">
            <div className="text-[10px] font-bold tracking-[0.6em] uppercase text-white/80">Technical Mastery</div>
            <h3 className="text-white text-6xl md:text-[8rem] font-serif font-light tracking-tighter leading-none">
              Elite Simulations,<br />
              Proven <span className="italic">Execution.</span>
            </h3>
          </div>
          <div className="w-[1px] h-24 bg-white/30"></div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="py-32 px-6 bg-cream">
        <div className="reveal max-w-[1400px] mx-auto grid lg:grid-cols-12 gap-16 border-t border-black/10 pt-16">
          <div className="lg:col-span-5 space-y-8">
            <div className="text-[10px] font-bold tracking-[0.3em] uppercase text-black/75">The Platform</div>
            <h2 className="text-6xl font-serif text-primary leading-[0.9] tracking-tight">
              Everything You <br /> Need to Ace <br /> the Assessment.
            </h2>
          </div>
          <div className="lg:col-span-7 flex flex-col justify-end">
            <p className="text-xl text-black/75 max-w-xl leading-relaxed">
              IntelliView is an all-in-one platform for real-time coding interviews, pair programming, and mock interview practice. Connect live, code together, and sharpen your skills to crack technical interviews with absolute confidence.
            </p>
          </div>
        </div>

        <div className="max-w-[1400px] mx-auto mt-24">
          {tracks.map((track) => (
            <SignInButton key={track.id} mode="modal">
              <div
                className={`reveal group relative border-t border-black/10 py-16 px-6 transition-all duration-700 cursor-pointer block ${track.active ? 'bg-secondary text-primary border-transparent shadow-2xl' : 'hover:bg-primary hover:text-white hover:border-transparent'}`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-12">
                  <div className="space-y-4">
                    <h3 className="text-5xl md:text-7xl font-serif font-medium tracking-tighter">
                      {track.name}
                    </h3>
                    <p className={`text-sm tracking-[0.1em] max-w-lg transition-opacity duration-500 ${track.active ? 'text-primary' : 'text-black/75 group-hover:text-white/90'}`}>
                      {track.desc}
                    </p>
                  </div>
                  
                  <div className={`size-20 rounded-full border flex items-center justify-center transition-all duration-500 ${track.active ? 'bg-white border-transparent text-secondary rotate-45' : 'border-black/20 group-hover:border-white/40 text-black group-hover:text-white group-hover:rotate-45'}`}>
                    <ArrowUpRight className="size-10" strokeWidth={1} />
                  </div>
                </div>
              </div>
            </SignInButton>
          ))}
          <div className="border-t border-black/10"></div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="py-40 px-6 bg-white overflow-hidden">
        <div className="reveal max-w-5xl mx-auto text-center mb-32 space-y-8">
          <h2 className="text-7xl md:text-[10rem] font-serif text-primary leading-[0.8] tracking-tighter">
            Insight, <br />
            Precision, <br />
            <span className="italic">Success.</span>
          </h2>
          <div className="w-16 h-[1px] bg-secondary mx-auto mt-8"></div>
        </div>

        <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {statsItems.map((item, i) => (
            <div 
              key={i}
              className="reveal group cursor-default"
            >
              <div className="aspect-[4/5] grayscale overflow-hidden mb-8 shadow-2xl bg-black/5">
                <img 
                  src={item.img} 
                  alt={item.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2s] ease-out" 
                  loading="lazy"
                />
              </div>
              <div className="space-y-4">
                <h4 className="text-[10px] font-bold tracking-[0.3em] uppercase text-primary border-b border-black/5 pb-4 transition-colors group-hover:text-secondary-dark group-hover:border-secondary/30">{item.title}</h4>
                <p className="text-sm text-black/75 leading-relaxed group-hover:text-black transition-colors">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-40 bg-primary relative overflow-hidden">
        {["-top-24 -right-24", "-bottom-24 -left-24"].map((corner) => (
          <div key={corner} className={`orbit absolute ${corner} size-96 border border-white/10 rounded-full`}>
            <span className="absolute -top-1 left-1/2 size-2 rounded-full bg-secondary" />
          </div>
        ))}

        <div className="reveal max-w-5xl mx-auto text-center space-y-16 relative z-10 px-6">
          <div className="space-y-4">
            <h2 className="text-6xl md:text-[9rem] font-serif text-white leading-[0.85] tracking-tighter">
              Elevate Your <br />
              Standard of <br />
              <span className="italic opacity-80">Execution.</span>
            </h2>
          </div>
          
          <div className="flex flex-col sm:flex-row justify-center items-center gap-12">
            <SignInButton mode="modal">
              <button className="px-16 py-6 bg-secondary text-primary font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-white hover:text-primary transition-all duration-500 shadow-2xl">
                Start Preparation
              </button>
            </SignInButton>
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-10 py-4 border-b border-white/20 text-white/80 font-bold uppercase tracking-[0.3em] text-[10px] hover:text-white hover:border-white transition-all"
            >
              Back to top
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-24 px-6 bg-primary text-cream">
        <div className="max-w-7xl mx-auto">
          {/* TOP SECTION */}
          <div className="flex flex-col md:flex-row items-start justify-between gap-12 mb-16">
            {/* LEFT: CREATOR PROFILE */}
            <div className="flex flex-col items-start gap-6 md:w-[65%] max-w-3xl text-left">
              <div className="flex items-center gap-4">
                <img
                  src="/profile.jpg"
                  alt="Prakhar Shahi profile"
                  className="size-20 rounded-full object-cover border border-white/20"
                />
                <div className="flex flex-col">
                  <h3 className="text-xl font-serif font-semibold text-white">
                    Prakhar Shahi
                  </h3>
                  <span className="text-sm text-white/80">
                    Creator of IntelliView
                  </span>
                </div>
              </div>
              
            </div>

            {/* RIGHT: SOCIAL LINKS */}
            <div className="flex gap-6 md:justify-end md:w-[35%]">
              <a
                href="https://www.linkedin.com/in/prakharshahisde"
                target="_blank"
                rel="noopener noreferrer"
                className="size-12 rounded-full border border-white/20 flex items-center justify-center hover:bg-secondary hover:border-secondary transition-all group"
              >
                <Linkedin className="size-5 opacity-80 group-hover:opacity-100 transition-opacity" />
              </a>
              <a
                href="https://github.com/prakhar-1310"
                target="_blank"
                rel="noopener noreferrer"
                className="size-12 rounded-full border border-white/20 flex items-center justify-center hover:bg-secondary hover:border-secondary transition-all group"
              >
                <Github className="size-5 opacity-80 group-hover:opacity-100 transition-opacity" />
              </a>
              <a
                href="mailto:prakharshahi9935@gmail.com"
                aria-label="Send an email"
                className="size-12 rounded-full border border-white/20 flex items-center justify-center hover:bg-secondary hover:border-secondary transition-all group"
              >
                <Mail className="size-5 opacity-80 group-hover:opacity-100 transition-opacity" />
              </a>
            </div>
          </div>

          {/* DIVIDER */}
          <div className="h-[1px] w-full bg-white/10 mb-16"></div>

          {/* MIDDLE SECTION - LOGO */}
          <div className="mb-16">
            <div className="space-y-6 max-w-sm">
              <div className="flex items-center gap-3">
                <div className="size-10 bg-white/10 rounded-full flex items-center justify-center overflow-hidden border border-secondary/30">
                  <img src="/logo.png" alt="IntelliView Logo" className="size-6 object-contain" />
                </div>
                <span className="text-2xl font-serif tracking-tighter uppercase">INTELLIVIEW</span>
              </div>
              <p className="text-white/80 text-sm leading-relaxed">
                Revolutionizing technical assessment through architectural precision and AI-powered collaboration.
              </p>
            </div>
          </div>

          {/* BOTTOM SECTION */}
          <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] tracking-wider uppercase opacity-75">
            <span>&copy; {new Date().getFullYear()} IntelliView. All rights reserved.</span>
            <span className="">
              Made with <span className="text-secondary">❤️</span> by Prakhar Shahi
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
export default HomePage;
