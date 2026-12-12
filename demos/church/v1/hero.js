const play = document.querySelector("#play-welcome");
const videoDialog = document.querySelector("#video-dialog");
const player = document.querySelector("#player");
const videoId = new URL(play.href).searchParams.get("v");
const heroVideo = document.querySelector("#hero-video");
const toggleHero = document.querySelector("#toggle-hero-video");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let heroPlayer;
let heroReady = false;
let heroWantsPlayback = !motionPreference.matches;

function syncHeroPlayback() {
  if (!heroReady) return;
  const shouldPlay = heroWantsPlayback && !videoDialog.open && !motionPreference.matches;
  toggleHero.textContent = shouldPlay ? "Pause video" : "Resume video";
  if (shouldPlay) {
    heroPlayer.mute();
    heroPlayer.playVideo();
  } else {
    heroPlayer.pauseVideo();
  }
}

toggleHero.addEventListener("click", () => {
  heroWantsPlayback = !heroWantsPlayback;
  syncHeroPlayback();
});
motionPreference.addEventListener("change", () => {
  if (heroReady) toggleHero.hidden = motionPreference.matches;
  if (motionPreference.matches) heroVideo.classList.remove("is-visible");
  syncHeroPlayback();
});

if (!motionPreference.matches) {
  window.onYouTubeIframeAPIReady = () => {
    const frame = document.createElement("iframe");
    frame.title = "Muted church welcome video";
    frame.tabIndex = -1;
    frame.allow = "autoplay; encrypted-media";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const params = new URLSearchParams({
      enablejsapi: "1", playsinline: "1", controls: "0", disablekb: "1",
      loop: "1", playlist: videoId, rel: "0", origin: window.location.origin
    });
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
    heroVideo.append(frame);
    heroPlayer = new window.YT.Player(frame, {
      events: {
        onReady() {
          heroReady = true;
          toggleHero.hidden = motionPreference.matches;
          syncHeroPlayback();
        },
        onStateChange({ data }) {
          if (data === window.YT.PlayerState.PLAYING && !motionPreference.matches) {
            heroVideo.classList.add("is-visible");
          }
        },
        onAutoplayBlocked() {
          heroWantsPlayback = false;
          toggleHero.textContent = "Start video";
        },
        onError() {
          heroVideo.classList.remove("is-visible");
          toggleHero.hidden = true;
        }
      }
    });
  };
  const youtubeApi = document.createElement("script");
  youtubeApi.src = "https://www.youtube.com/iframe_api";
  youtubeApi.async = true;
  document.head.append(youtubeApi);
}

play.setAttribute("aria-haspopup", "dialog");
play.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  videoDialog.showModal();
  syncHeroPlayback();
  const frame = document.createElement("iframe");
  frame.title = "Welcome to Mosaic Church — YouTube video";
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`;
  player.append(frame);
});
videoDialog.addEventListener("close", () => {
  player.replaceChildren();
  syncHeroPlayback();
  play.focus();
});
