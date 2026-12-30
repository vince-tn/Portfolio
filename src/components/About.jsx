import Art from './Art';
import './About.css';

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

export default function About() {
  return (
    <section id="about" className="about">
      <Art id="me" />
      <div className="about-text">
        <h2>About</h2>
        <p>
          I&apos;m a full stack developer from the Philippines. I build web apps from the interface to the database, and
          I run the servers they live on.
        </p>
        <p>
          I studied computer engineering at Cavite State University, so I also work with hardware, automation and
          machine learning.
        </p>
        <p className="also">
          Films on <Out href="https://letterboxd.com/Vince_tn/">Letterboxd</Out>, books
          on <Out href="https://www.goodreads.com/user/show/193170110-paul-alcantara">Goodreads</Out>, music
          on <Out href="https://open.spotify.com/user/21ejj7gjbgpyqvi46nbkjbwdq">Spotify</Out> and anime
          on <Out href="https://myanimelist.net/profile/Vince_tn">MyAnimeList</Out>.
        </p>
      </div>
    </section>
  );
}
