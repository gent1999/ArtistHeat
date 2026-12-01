import { notFound, permanentRedirect, redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { api, ApiError } from '@/lib/api';
import {
  formatDate,
  primaryCategoryOf,
  estimateReadingTimeMinutes,
  parseSpotifyEmbedUrl,
  buildSoundcloudEmbedUrl,
  parseYoutubeEmbedUrl,
  plainTextExcerpt,
} from '@/lib/format';
import { SITE_URL } from '@/lib/site';
import { cloudinaryOgImage } from '@/lib/cloudinary';
import { editorialTypeLabelsOf } from '@/lib/editorial-types';
import { ShareBar } from '@/components/ShareBar';
import { AuthorCard } from '@/components/AuthorCard';
import { RandomArticlesRail } from '@/components/RandomArticlesRail';
import { NewsletterWidget } from '@/components/NewsletterWidget';
import { SpotifyPlaylistWidget } from '@/components/SpotifyPlaylistWidget';
import { AdColumn } from '@/components/AdColumn';

type Props = {
  params: Promise<{ slug: string }>;
};

async function loadArticle(slug: string) {
  try {
    const { article } = await api.getArticle(slug);
    return article;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

// Checked only when an article actually 404s (renamed/old WordPress slugs),
// never on a normal article view -- see proxy.ts for why this moved out of
// the middleware's per-request path.
async function findLegacyRedirect(path: string) {
  try {
    const { redirect: target } = await api.lookupRedirect(path);
    return target;
  } catch {
    return null;
  }
}

// Required for ISR on a dynamic segment at all -- without generateStaticParams
// (even an empty one), Next server-renders this route on every request
// regardless of getArticle's own revalidate/tags. Returning [] means no
// article is prerendered at build (dynamicParams defaults to true), so the
// first request for a given slug renders live and every one after that is
// served from cache until the revalidate window or an admin updateTag/purge.
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) return {};

  const title = article.seoTitle || article.title;
  // seoDescription/excerpt are almost never set in practice, so fall back to
  // a plain-text snippet of the article body -- otherwise Discord/X/iMessage
  // embeds render with just a title and image, no description text.
  const description = article.seoDescription || article.excerpt || plainTextExcerpt(article.content);
  // Falls back to the site banner when the article has no image of its
  // own -- an article's openGraph/twitter blocks fully replace (not merge
  // with) the root layout's defaults, so without this an imageless article
  // would share with no preview image at all instead of inheriting one.
  const shareImage = cloudinaryOgImage(article.ogImageUrl || article.featuredImage?.sourceUrl || '/artistheat_banner.png');
  const canonicalUrl = article.canonicalUrl || `${SITE_URL}/${article.slug}`;

  return {
    title,
    description,
    // Respect an explicit canonical (e.g. syndicated content) when set;
    // otherwise self-canonical to this article's own URL. Never leave
    // canonical unset -- an unset canonical is exactly what let Google
    // treat this page as having no stated identity.
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      type: 'article',
      url: canonicalUrl,
      images: [shareImage],
      // The root layout's openGraph.siteName doesn't carry over here --
      // a page's own openGraph block fully replaces the layout's rather
      // than merging with it, so without this Discord/X/etc. embeds show
      // no site-name label above the title at all.
      siteName: 'ArtistHeat',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, { settings }, { banners }, { articles: candidateArticles }] = await Promise.all([
    loadArticle(slug),
    api.getSiteSettings(),
    api.getAds(),
    // A generous candidate pool for the right rail -- it's shuffled and
    // trimmed client-side in RandomArticlesRail, so this just needs to be
    // large enough that a long article never runs out of cards to add.
    api.listArticles({ pageSize: 30 }),
  ]);
  if (!article) {
    const legacy = await findLegacyRedirect(`/${slug}`);
    if (legacy) {
      if (legacy.statusCode === 301 || legacy.statusCode === 308) permanentRedirect(legacy.toPath);
      redirect(legacy.toPath);
    }
    notFound();
  }

  const primaryCategory = primaryCategoryOf(article);
  const editorialLabels = editorialTypeLabelsOf(article);
  const readingTime = estimateReadingTimeMinutes(article.content);
  const spotifyEmbedUrl = parseSpotifyEmbedUrl(article.spotifyUrl);
  const soundcloudEmbedUrl = buildSoundcloudEmbedUrl(article.soundcloudUrl);
  // Up to two YouTube videos, shown stacked in this order.
  const youtubeEmbedUrls = [article.youtubeUrl, article.youtubeUrl2]
    .map((url) => parseYoutubeEmbedUrl(url))
    .filter((url): url is string => Boolean(url));
  // Gating here (not inside AdColumn) keeps "is there anything to put in the
  // left column" decided in one place -- when there's nothing to show, the
  // grid collapses to 2 columns instead of reserving an empty 320px gutter.
  const showAds = settings.adsEnabled && banners.length > 0;
  const railCandidates = candidateArticles.filter((a) => a.id !== article.id);

  return (
    <div className="mx-auto max-w-[1460px] px-4 py-8">
      <nav className="mb-4 truncate text-xs font-semibold uppercase tracking-wide text-neutral-500">
        <Link href="/" className="hover:text-red-600">
          Home
        </Link>
        <span className="mx-2">&gt;</span>
        <span className="text-neutral-400">{article.title}</span>
      </nav>

      <div
        className={
          showAds
            ? 'grid grid-cols-1 items-start gap-10 lg:grid-cols-[320px_1fr_320px]'
            : 'grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_320px]'
        }
      >
        {showAds ? <AdColumn banners={banners} className="hidden flex-col gap-4 lg:flex" /> : null}

        <article>
          <div className="relative block aspect-[4/3] overflow-hidden bg-neutral-900 sm:aspect-[16/9] lg:aspect-auto lg:h-[460px]">
            {article.featuredImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={article.featuredImage.sourceUrl}
                alt={article.featuredImage.altText || article.title}
                className="h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6">
              <div className="flex flex-wrap items-center gap-2">
                {article.isFeatured ? (
                  <span className="inline-block w-fit bg-red-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">Featured</span>
                ) : primaryCategory ? (
                  <Link
                    href={`/category/${primaryCategory.slug}`}
                    className="inline-block w-fit bg-red-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white hover:bg-red-700"
                  >
                    {primaryCategory.name}
                  </Link>
                ) : null}
                {editorialLabels.map((label) => (
                  <span
                    key={label}
                    className="inline-block w-fit border border-white/40 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white"
                  >
                    {label}
                  </span>
                ))}
              </div>
              <h1 className="text-2xl font-semibold leading-tight text-white sm:text-4xl">{article.title}</h1>
              <div className="flex items-center gap-2 text-sm text-neutral-200">
                {article.publishedAt ? <span>{formatDate(article.publishedAt)}</span> : null}
                <span aria-hidden="true">&bull;</span>
                <span>{readingTime} min read</span>
              </div>
            </div>
          </div>

          <ShareBar title={article.title} imageUrl={article.featuredImage?.sourceUrl} />

          <div
            id="article-text"
            className="prose prose-neutral mt-8 max-w-none prose-headings:font-bold prose-a:text-red-600"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {spotifyEmbedUrl ? (
            <div className="mt-10">
              <iframe
                src={spotifyEmbedUrl}
                width="100%"
                height="380"
                style={{ border: 0 }}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                title="Spotify player"
              />
            </div>
          ) : null}

          {soundcloudEmbedUrl ? (
            <div className="mt-10">
              <iframe
                src={soundcloudEmbedUrl}
                width="100%"
                height="300"
                style={{ border: 0 }}
                allow="autoplay"
                loading="lazy"
                title="SoundCloud player"
              />
            </div>
          ) : null}

          {youtubeEmbedUrls.map((embedUrl, index) => (
            <div key={embedUrl + index} className="mt-10 aspect-video w-full">
              <iframe
                src={embedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                loading="lazy"
                title={youtubeEmbedUrls.length > 1 ? `YouTube video ${index + 1}` : 'YouTube video'}
              />
            </div>
          ))}

          {article.galleryImages.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {article.galleryImages.map(({ media }) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={media.id}
                  src={media.sourceUrl}
                  alt={media.altText || article.title}
                  className="aspect-square w-full object-cover"
                />
              ))}
            </div>
          ) : null}

          {article.articleTags.length ? (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-neutral-200 pt-6">
              {article.articleTags.map(({ tag }) => (
                <Link
                  key={tag.id}
                  href={`/tag/${tag.slug}`}
                  className="bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          ) : null}
        </article>

        <aside className="flex flex-col gap-8">
          <NewsletterWidget />
          {article.author ? <AuthorCard author={article.author} /> : null}
          <SpotifyPlaylistWidget />
          <RandomArticlesRail candidates={railCandidates} />
        </aside>
      </div>
    </div>
  );
}
