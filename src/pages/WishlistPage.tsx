import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchUserFavorites, toggleFavoriteItem } from '../services/firestoreService';
import { Favorite } from '../types';
import { ImageWithFallback } from '../components/ui/Primitives';

export function WishlistPage() {
  const { user, isEmailVerified } = useAuth();
  const { showToast } = useToast();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isEmailVerified) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchUserFavorites(user.uid)
      .then(setFavorites)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, isEmailVerified]);

  const handleRemove = async (fav: Favorite) => {
    await toggleFavoriteItem({
      itemType: fav.itemType,
      itemId: fav.itemId,
      title: fav.title,
      currentlySaved: true,
    });
    setFavorites((prev) => prev.filter((item) => item.id !== fav.id));
    showToast('Removed from wishlist', fav.title, 'info');
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Heart className="h-10 w-10 text-[#B85A3A] mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#1E2420]">
          Your Saved Himalayan Wishlist
        </h1>
        <p className="mt-2 text-sm text-[#4A524D]">
          Sign in to save favourite village homestays, destinations, and cultural experiences across devices.
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg"
        >
          Sign In to View Wishlist
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-[#E2DDD3] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
          Saved Collection
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#1E2420]">
          Wishlist &amp; Favourites
        </h1>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-[#6B736E]">Loading saved items...</p>
      ) : favorites.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E2DDD3] bg-white p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#1E2420]">
            No saved stays or destinations yet
          </p>
          <p className="mt-2 text-sm text-[#4A524D]">
            Tap the heart icon on any homestay, village destination, or cultural experience to save it here.
          </p>
          <Link
            to="/homestays"
            className="mt-5 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg"
          >
            Explore Homestays
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((fav) => {
            const href =
              fav.itemType === 'homestay'
                ? `/homestays/${fav.itemId}`
                : fav.itemType === 'destination'
                  ? `/destinations/${fav.itemId}`
                  : '/experiences';

            return (
              <div
                key={fav.id}
                className="rounded-xl border border-[#E2DDD3] bg-white overflow-hidden flex flex-col"
              >
                <Link to={href} className="aspect-[4/3] bg-[#EFECE6] overflow-hidden block">
                  <ImageWithFallback
                    src={fav.imageUrl}
                    alt={fav.title}
                    fallbackTitle={fav.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-[#6B736E]">{fav.itemType}</p>
                    <Link to={href}>
                      <h2 className="mt-1 font-display text-lg font-semibold text-[#1E2420] hover:text-[#1B4332]">
                        {fav.title}
                      </h2>
                    </Link>
                    {fav.subtitle && <p className="mt-1 text-xs text-[#4A524D]">{fav.subtitle}</p>}
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between">
                    <Link to={href} className="text-xs font-semibold text-[#1B4332] hover:underline">
                      Open Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(fav)}
                      className="inline-flex items-center gap-1 text-xs text-[#B85A3A] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
