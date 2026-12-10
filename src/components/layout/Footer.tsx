import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#E2DDD3] bg-[#EFECE6] text-[#2C332F]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <Link to="/" className="font-display text-2xl font-semibold text-[#1B4332]">
              Uchaai
            </Link>
            <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">
              Do not just visit the Himalayas. Live the Himalayan life alongside local families across Uttarakhand and Himachal Pradesh.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Explore Villages
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A524D]">
              <li><Link to="/destinations/munsiyari" className="hover:text-[#1B4332]">Munsiyari &amp; Sarmoli</Link></li>
              <li><Link to="/destinations/tirthan-valley" className="hover:text-[#1B4332]">Tirthan Valley &amp; Jibhi</Link></li>
              <li><Link to="/destinations/spiti-valley" className="hover:text-[#1B4332]">Spiti Valley</Link></li>
              <li><Link to="/destinations/khirsu" className="hover:text-[#1B4332]">Khirsu &amp; Garhwal</Link></li>
              <li><Link to="/destinations/naggar" className="hover:text-[#1B4332]">Naggar &amp; Kalpa</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Cultural Life
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A524D]">
              <li><Link to="/homestays" className="hover:text-[#1B4332]">All Village Homestays</Link></li>
              <li><Link to="/experiences" className="hover:text-[#1B4332]">Cultural Experiences</Link></li>
              <li><Link to="/cuisine" className="hover:text-[#1B4332]">Himalayan Cuisine</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#1B4332]">Saved Wishlist</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Community &amp; Trust
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A524D]">
              <li><Link to="/our-story" className="hover:text-[#1B4332]">Our Story &amp; Responsible Travel</Link></li>
              <li><Link to="/become-a-host" className="hover:text-[#1B4332]">Become a Village Host</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#1B4332]">Traveller Dashboard</Link></li>
              <li><Link to="/host" className="hover:text-[#1B4332]">Host Dashboard</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#E2DDD3] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B736E]">
          <p>© {new Date().getFullYear()} Uchaai Himalayan Homestays. Supporting rural livelihoods and responsible mountain hospitality.</p>
          <p>Sample demonstration profiles are clearly labeled and do not represent verified private residences.</p>
        </div>
      </div>
    </footer>
  );
}
