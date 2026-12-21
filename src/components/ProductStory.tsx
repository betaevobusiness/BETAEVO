import { BETAEVO_PRODUCT } from '../data/product';
import { ProductPhoto } from './ProductPhoto';

interface StoryBeat {
  eyebrow: string;
  headline: string;
  body: string;
  bgClass: string;
  photoId: string;
  reverse?: boolean;
}

const STORY_BEATS: StoryBeat[] = [
  {
    eyebrow: 'Charging Case',
    headline: 'Pearl-White & Mirror Chrome.',
    body: 'Pearl-white upper shell paired with a mirror-chrome lower chassis, rear hinge, and recessed USB-C port.',
    bgClass: 'bg-[#080B12]',
    photoId: 'closed-case',
  },
  {
    eyebrow: 'Earbuds',
    headline: 'Open-Ear C-Bridge Fit.',
    body: 'Contoured C-bridge arch with polished chrome housings and gold charging contacts.',
    bgClass: 'bg-[#10182A]',
    photoId: 'earbuds-macro',
    reverse: true,
  },
  {
    eyebrow: 'Inside the Case',
    headline: 'Dedicated L / R Wells.',
    body: 'Individual magnetic seating for both earbuds with gold charging pins.',
    bgClass: 'bg-[#151C2B]',
    photoId: 'case-and-earbuds',
  },
];

export function ProductStory() {
  return (
    <div id="product-story">
      {STORY_BEATS.map((beat) => {
        const mediaItem =
          BETAEVO_PRODUCT.media.find((m) => m.id === beat.photoId) ??
          BETAEVO_PRODUCT.media[0];
        return (
          <section
            key={beat.eyebrow}
            className={`${beat.bgClass} border-t border-[#303644]/60 py-20 text-[#F5EFE3] sm:py-24`}
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12">
              <div
                className={`lg:col-span-7 ${
                  beat.reverse ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <div className="overflow-hidden rounded-2xl border border-[#303644] bg-[#080B12]">
                  <div className="aspect-[16/10] w-full">
                    <ProductPhoto
                      src={mediaItem.src}
                      kind={mediaItem.kind}
                      alt={mediaItem.alt}
                      imgClassName="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-5 ${
                  beat.reverse ? 'lg:order-1' : 'lg:order-2'
                }`}
              >
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#F27C72]">
                  {beat.eyebrow}
                </span>

                <h3 className="font-display font-display-tracking mt-4 text-3xl font-extrabold leading-[1.08] text-[#F5EFE3] sm:text-4xl">
                  {beat.headline}
                </h3>

                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#A7ABB5] sm:text-base">
                  {beat.body}
                </p>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
