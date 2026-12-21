export function BrandExperience() {
  return (
    <section className="relative border-t border-[#303644]/60 bg-[#151C2B] py-20 text-[#F5EFE3] sm:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {[
            {
              title: 'Pearl White & Chrome',
              copy: 'Two-tone charging case with a recessed USB-C port.',
            },
            {
              title: 'Open-Ear C-Bridge',
              copy: 'Lightweight clip-on earbuds with dedicated L/R wells.',
            },
            {
              title: '15-Day Exchange',
              copy: 'Valid from your delivery date with order verification.',
            },
          ].map((item) => (
            <div key={item.title} className="border-t border-[#303644] pt-6">
              <h3 className="font-display text-lg font-bold text-[#F5EFE3]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7ABB5]">
                {item.copy}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
