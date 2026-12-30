import './About.css';

export default function About() {
  return (
    <section id="about" className="about" data-scene="about">
      <div className="about-text">
        <h2>So what do you do?</h2>
        <p>
          I&apos;m Paul, a full stack developer. I build the part people click, the part that answers them, and the
          server they both live on.
        </p>
        <p>
          Outside of coding I&apos;m into films (<a href="https://letterboxd.com/Vince_tn/" target="_blank" rel="noopener noreferrer">Letterboxd</a>),
          books (<a href="https://www.goodreads.com/user/show/193170110-paul-alcantara" target="_blank" rel="noopener noreferrer">Goodreads</a>),
          music (<a href="https://open.spotify.com/user/21ejj7gjbgpyqvi46nbkjbwdq" target="_blank" rel="noopener noreferrer">Spotify</a>)
          and anime (<a href="https://myanimelist.net/profile/Vince_tn" target="_blank" rel="noopener noreferrer">MyAnimeList</a>),
          just like everybody else.
        </p>
        <p>
          <a href="/Paul-Alcantara-Resume.pdf" target="_blank" rel="noopener">Read my résumé</a>
        </p>
      </div>
    </section>
  );
}
