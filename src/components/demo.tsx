import { useContext, useEffect, type CSSProperties } from "react"
import { Website, camoSprintId } from "./website"
import ChromeLogo from "./chrome-logo"
import StoryCopy from "./story-copy"
import { formatPeso } from "@/lib/money"


import { useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import ClothingRailHero from "@/components/ui/product-rail-gallery";
import type { RailGarment } from "@/components/ui/product-rail-gallery";

export const catalogPrices = {
  "puffer": 2950,
  "camoSprint": 1250,
  "shellJacket": 2150,
  "shellPants": 1650,
  "fleeceShorts": 1050,
  "doubleKnee": 1350,
  "camoCargo": 1250
} as const

function hoodedPuffer(color: "Black" | "Red"): RailGarment {
  const id = "result-puffer-" + color.toLowerCase()
  return {
    id, name: "RESULT Hooded Puffer · " + color, kind: "jacket",
    color: color === "Black" ? "#171719" : "#b72530",
    tag: formatPeso(catalogPrices.puffer),
    description: "A boxy puffer cut just above the hip, with broad quilted panels and an oversized padded hood. The RESULT wordmark sits on the chest and the Track Star marks the upper back.",
    details: ["Oversized hood", "Slightly cropped fit", "Full zip"],
    image: "/" + id + "-front.png",
    backImage: "/" + id + "-back.png",
    sideImage: "/" + id + "-side.png",
    modelImage: "/" + id + "-model.jpg",
  }
}

export { camoSprintId } from "./website"

export const RAIL_DEMO_ITEMS: RailGarment[] = [
  {
    id: camoSprintId,
    name: "RESULT Camo Sprint Long Sleeve",
    kind: "knit",
    color: "#505336",
    tag: formatPeso(catalogPrices.camoSprint),
    description: "Olive camo in a textured waffle knit. A small yellow RESULT sits on the left chest, with the running R across the back.",
    details: ["Boxy fit", "Raglan sleeves", "Ribbed cuffs"],
    image: "/camo-sprint-front.svg",
    backImage: "/camo-sprint-back.svg",
    sideImage: "/camo-sprint-side.svg",
    modelImage: "/camo-sprint-model.png",
  },
  hoodedPuffer("Black"),
  {
    id: "result-shell-jacket",
    name: "Result Shell Track Jacket",
    kind: "jacket",
    color: "#121212",
    tag: formatPeso(catalogPrices.shellJacket),
    description: "White piping runs across the chest and sleeves of this black shell jacket. A full-length zip closes the stand collar, with a small RESULT chest mark and a larger wordmark across the back.",
    details: ["Full-zip stand collar", "Elastic cuffs and hem", "Shell tracksuit"],
    image: "/result-shell-jacket-front.png",
    backImage: "/result-shell-jacket-back.png",
    sideImage: "/result-shell-jacket-side.png",
    modelImage: "/result-shell-lookbook.png",
  },
  {
    id: "push-r-black",
    name: "Push R Tee · Black",
    kind: "tee",
    color: "#101010",
    tag: formatPeso(900),
    description: "A cream figure leans into a cobalt-blue R sign at the center of a black oversized tee. A white RESULT label sits inside the collar.",
    details: ["Center chest graphic", "Dropped shoulders", "Plain back"],
    image: "/push-r-front.png",
    backImage: "/plaid-black-back.png",
    sideImage: "/plaid-black-side.png",
    modelImage: "/push-r-model.png",
  },
  {
    id: "stack-check-white",
    name: "Stack Check Tee · White",
    kind: "tee",
    color: "#fafafa",
    tag: formatPeso(900),
    description: "Light camel plaid fills the stacked RES / ULT letters, with a small star beside the S. Finished with a RESULT neck label and a plain back.",
    details: ["Plaid front print", "Oversized fit", "Plain back"],
    image: "/plaid-white-front.png",
    backImage: "/plaid-white-back.png",
    sideImage: "/plaid-white-side.png",
    modelImage: "/plaid-white-model.png",
  },
  {
    id: "result-script-tee",
    name: "Result Script Tee · Black",
    kind: "tee",
    color: "#101010",
    tag: formatPeso(900),
    description: "A small white Result signature sits high on the chest. Across the back, the script stretches from shoulder to shoulder.",
    details: ["Boxy cropped fit", "Center chest print", "Shoulder-wide back print"],
    image: "/result-script-front.svg",
    backImage: "/result-script-back.svg",
    sideImage: "/result-script-side.svg",
    modelBackImage: "/result-script-model.png",
  },
  {
    id: "track-star-runner-tee",
    name: "Track Star Runner Tee · Black",
    kind: "tee",
    color: "#121212",
    tag: formatPeso(900),
    description: "An oversized white Track Star and RESULT wordmark stretch across the center chest. The back carries the R alone, with a sharp tip and lightly distressed ink.",
    details: ["Dropped shoulders", "Oversized center chest print", "Distressed back print"],
    image: "/runner-tee-front.png",
    backImage: "/runner-tee-back.png",
    sideImage: "/runner-tee-profile.svg",
    modelImage: "/runner-tee-model.png",
    modelBackImage: "/runner-tee-model-back.png",
  },
  {
    id: "stop-copying-tee",
    name: "Stop Copying Me Tee · Black",
    kind: "tee",
    color: "#121212",
    tag: formatPeso(900),
    description: "STOP COPYING ME YOU'RE NOT EVEN DOING IT RIGHT. White lettering over a small RESULT wordmark on a black oversized tee.",
    details: ["Dropped shoulders", "Front graphic", "Plain back"],
    image: "/stop-copying-front.png",
    backImage: "/stop-copying-back.png",
    sideImage: "/stop-copying-side.png",
    modelImage: "/stop-copying-model.png",
  },

];

export const SHORTS: RailGarment[] = [
  {
    id: "result-shell-pants",
    name: "Result Wide-Leg Track Pants",
    color: "#121212",
    rackLength: 1.18,
    tag: formatPeso(catalogPrices.shellPants),
    description: "Full-length black shell pants with a low-slung fit and wide legs that stack over sneakers. A drawstring adjusts the waist, and white piping frames the pockets.",
    details: ["Wide straight leg", "Drawstring waist", "Shell tracksuit"],
    image: "/result-shell-pants-front.png",
    backImage: "/result-shell-pants-back.png",
    sideImage: "/result-shell-pants-side.png",
    modelImage: "/result-shell-lookbook.png",
  },
  {
    id: "track-fleece-shorts",
    name: "Track Star Fleece Sweatshorts",
    tag: formatPeso(catalogPrices.fleeceShorts),
    image: "/shorts/track-fleece-front.png",
    backImage: "/shorts/track-fleece-back.png",
    sideImage: "/shorts/track-fleece-side.png",
    modelImage: "/shorts/track-fleece-model.png",
    modelBackImage: "/shorts/track-fleece-model-back.png",
    description: "Wide black fleece legs fall below the knee to distressed hems. A small white Track Star and RESULT wordmark sit on the left thigh, with a larger embroidered symbol on the right back pocket.",
    details: ["Three-quarter length", "Elastic waistband", "Distressed hems"],
  },
  {
    id: "stone-double-knee", name: "Stone Double-Knee Sweatshorts", tag: formatPeso(catalogPrices.doubleKnee),
    image: "/shorts/stone-double-knee-front.png", backImage: "/shorts/stone-double-knee-back.png",
    sideImage: "/shorts/stone-double-knee-side.png", modelImage: "/shorts/stone-double-knee-model.png",
    description: "Washed charcoal fleece with frayed double knees and crystal-set side seams. Gray RESULT embroidery sits above the left knee, with a stitched badge on the right back pocket.",
    details: ["Three-quarter length", "Elastic waist", "Distressed fleece"],
  },
  { id: "result-camo", name: "RESULT camo cargo shorts", tag: formatPeso(catalogPrices.camoCargo),
    image: "/shorts/result-camo-front.png", backImage: "/shorts/result-camo-back.png", sideImage: "/shorts/result-camo-side.png",
    description: "Woodland camo cargo shorts with a distressed yellow RESULT print across the front.", details: ["Wide leg", "Cargo pockets", "Buttoned back pockets"] },
];

export const STORE_ITEMS: (RailGarment & { category: string })[] = [
  { id: "result-check-belt", name: "RESULT Check Belt", category: "Accessories", image: "/result-check-belt-front.png", modelImage: "/result-check-belt-model.png", tag: formatPeso(850), description: "Camel check, oxblood pinstripes and dark leather edging meet an oval brass buckle cast with the RESULT Track Star." },
  ...["Black", "White"].map(color => ({
    id: "result-skull-cap-" + color.toLowerCase(),
    name: "RESULT Skull Cap \u00b7 " + color,
    category: "Accessories",
    image: "/skull-cap-" + color.toLowerCase() + "-front.png",
    modelImage: "/skull-cap-" + color.toLowerCase() + "-model.jpg",
    tag: formatPeso(450),
    description: "A cuffless skull cap with the RESULT wordmark and Track Star printed along the hem.",
  })),
  ...RAIL_DEMO_ITEMS.map(item => ({ ...item, category: "Tops" })),
  { ...hoodedPuffer("Red"), category: "Tops" },
  {
    ...RAIL_DEMO_ITEMS.find(item => item.id === "stack-check-white")!,
    id: "stack-check-black",
    category: "Tops",
    name: "Stack Check Tee · Black",
    color: "#101010",
    image: "/plaid-black-front.png",
    backImage: "/plaid-black-back.png",
    sideImage: "/plaid-black-side.png",
    modelImage: "/plaid-black-model.png",
  },
  {
    ...RAIL_DEMO_ITEMS.find(item => item.id === "stop-copying-tee")!,
    id: "stop-copying-tee-white",
    category: "Tops",
    name: "Stop Copying Me Tee · White",
    color: "#fafafa",
    description: "Black lettering and a small RESULT wordmark on a white oversized tee. Plain back.",
    image: "/stop-copying-white-front.png",
    backImage: "/stop-copying-white-back.png",
    sideImage: "/stop-copying-white-side.png",
    modelImage: "/stop-copying-white-model.png",
  },
  ...SHORTS.map(item => ({ ...item, category: "Shorts" })),
];

function StoryVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    function sync() {
      if (!video) return
      if (!visible || document.hidden || motion.matches) {
        video.pause()
        return
      }
      video.muted = true
      if (video.paused) void video.play().catch(() => {
        // Keep the poster visible and retry on the next user gesture.
      })
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(video)
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    document.addEventListener("pointerup", sync)
    return () => {
      observer.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      document.removeEventListener("pointerup", sync)
    }
  }, [])
  return <video ref={ref} className="story-film" aria-hidden="true" muted playsInline loop
    poster="/nyc-crosswalk-poster.jpg" preload="metadata">
    <source media="(max-width: 1024px)" src="/nyc-crosswalk-mobile.mp4" type="video/mp4"/>
    <source src="/nyc-crosswalk.mp4" type="video/mp4"/>
  </video>
}

export default function ClothingRailHeroDemo({ children, autoplay = true, items = RAIL_DEMO_ITEMS, shorts = SHORTS }: { children?: React.ReactNode; autoplay?: boolean; items?: RailGarment[]; shorts?: RailGarment[] }) {
  const showroom = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const racks = showroom.current?.querySelectorAll<HTMLElement>(".result-showroom")
    if (!racks || !("IntersectionObserver" in window)) return
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle("rack-offscreen", !isIntersecting)
      }
    })
    racks.forEach(rack => observer.observe(rack))
    return () => {
      observer.disconnect()
      racks.forEach(rack => rack.classList.remove("rack-offscreen"))
    }
  }, [])
  const { site } = useContext(Website)
  const backdrop = (photo: string) => photo ? { "--store-photo": 'url("' + photo + '")' } as CSSProperties : undefined
  const [shirtHeight, setShirtHeight] = useState(300);
  useLayoutEffect(() => {
    const hero = showroom.current;
    const header = document.querySelector<HTMLElement>(".store-header");
    if (!hero || !header) return;
    let observer: IntersectionObserver;
    function measure() {
      const height = header!.offsetHeight;
      hero!.style.setProperty("--nav-height", height + "px");
      const update = () => header!.classList.toggle("over-showroom", hero!.getBoundingClientRect().bottom > height);
      update();
      observer?.disconnect();
      observer = new IntersectionObserver(update, { rootMargin: `-${height}px 0px 0px 0px` });
      observer.observe(hero!);
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(header);
    return () => {
      resize.disconnect();
      observer.disconnect();
      header.classList.remove("over-showroom");
    };
  }, []);
  return (
    <>
      <div ref={showroom}>
      <div style={backdrop(site.topsPhoto)} className="result-showroom flex min-h-[80svh] items-center">
      <ClothingRailHero
        id="collection"
        items={items}
        onGarmentHeightChange={setShirtHeight}
        hanger="none"
        eyebrow={site.eyebrow}
        heading={site.heading}
        caption={site.caption}
        autoplay={site.autoplay && autoplay && items.length <= 8}
        action={
          <a href="#shop-shirts" className="rack-shop-button">
            {site.topsButton} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        }
      />
      </div>
      {children}
      <div style={backdrop(site.bottomsPhoto)} className="result-showroom shorts-showroom">
      <ClothingRailHero
        id="shorts-rack"
        items={shorts}
        hanger="none"
        heading={site.bottoms}
        caption={site.bottomsCaption}
        garmentHeight={Math.round(shirtHeight * 0.8)}
        autoplay={site.autoplay && autoplay && shorts.length <= 8}
        action={<a href="#shop-shorts" className="rack-shop-button">{site.bottomsButton} <ArrowUpRight size={16} aria-hidden="true" /></a>}
      />
      </div>
      <section aria-labelledby="collection-story" className="collection-story">
        {site.storyPhoto ? <img className="story-film" src={site.storyPhoto} alt="" /> : <StoryVideo />}
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-[5.5rem] sm:grid-cols-2 sm:px-10 md:py-[8.5rem]">
          <div className="story-emblem justify-self-center"><ChromeLogo /></div>
          <div className="story-copy">
            <h2 id="collection-story" className="result-wordmark text-5xl sm:text-6xl">{site.storyTitle}</h2>
            <div className="mt-6 max-w-lg text-base leading-relaxed text-white drop-shadow-md sm:text-lg"><StoryCopy text={site.story}/></div>
          </div>
        </div>
      </section>
      </div>

    </>
  );
}
