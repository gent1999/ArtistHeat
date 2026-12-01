'use client';

import { useState, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { createArticleAction } from '../../../actions';
import { slugify } from '@/lib/format';
import { uploadImageToCloudinary } from '@/lib/upload';
import { ContentEditor } from '../ContentEditor';
import { GallerySlots } from '../GallerySlots';
import { EDITORIAL_TYPES, EDITORIAL_TYPE_LABELS } from '@/lib/editorial-types';
import type { Author, Category } from '@/lib/api';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
    >
      {pending ? 'Publishing…' : 'Publish Article'}
    </button>
  );
}

const inputClass = 'w-full border border-neutral-300 px-3 py-2 text-sm focus:border-red-600 focus:outline-none';
const labelClass = 'mb-1 block text-sm font-medium';

export function NewArticleForm({
  authors,
  categories,
  existingTagNames,
  canFeature,
}: {
  authors: Author[];
  categories: Category[];
  existingTagNames: string[];
  canFeature: boolean;
}) {
  const [state, formAction] = useActionState(createArticleAction, undefined);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [checkedCategoryIds, setCheckedCategoryIds] = useState<number[]>([]);
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const url = await uploadImageToCloudinary(file);
      setFeaturedImageUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-6">
      <div>
        <label htmlFor="title" className={labelClass}>
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          className={inputClass}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
      </div>

      <div>
        <label htmlFor="slug" className={labelClass}>
          Slug
        </label>
        <input
          id="slug"
          name="slug"
          required
          pattern="[a-z0-9\-]+"
          title="Lowercase letters, numbers, and hyphens only"
          className={inputClass}
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugTouched(true);
          }}
        />
        <p className="mt-1 text-xs text-neutral-500">Article will live at /{slug || '...'}</p>
      </div>

      <div>
        <label htmlFor="excerpt" className={labelClass}>
          Excerpt (optional)
        </label>
        <textarea id="excerpt" name="excerpt" rows={2} className={inputClass} />
      </div>

      <ContentEditor initialValue="" initialFormat="markdown" />

      <div>
        <label htmlFor="author" className={labelClass}>
          Author
        </label>
        <input id="author" name="author" list="existing-authors" placeholder="Author name" className={inputClass} />
        <datalist id="existing-authors">
          {authors.map((author) => (
            <option key={author.id} value={author.name} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-neutral-500">Existing bylines are reused; a new name creates one.</p>
      </div>

      <div>
        <label className={labelClass}>Featured image</label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="featuredImageUrl" className="mb-1 block text-xs text-neutral-600">
              Image URL
            </label>
            <input
              id="featuredImageUrl"
              name="featuredImageUrl"
              type="url"
              placeholder="https://..."
              className={inputClass}
              value={featuredImageUrl}
              onChange={(e) => setFeaturedImageUrl(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="featuredImageAlt" className="mb-1 block text-xs text-neutral-600">
              Image alt text
            </label>
            <input id="featuredImageAlt" name="featuredImageAlt" className={inputClass} />
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <span className="text-xs text-neutral-500">or</span>
          <label className="cursor-pointer border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:border-red-600 hover:text-red-600">
            {uploading ? 'Uploading…' : 'Upload image'}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={handleFileChange} />
          </label>
          {uploadError ? <span className="text-xs text-red-600">{uploadError}</span> : null}
        </div>

        {featuredImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={featuredImageUrl} alt="" className="mt-3 h-32 w-auto border border-neutral-300 object-cover" />
        ) : null}
      </div>

      <GallerySlots initial={[]} />

      <fieldset className="flex flex-col gap-4 border border-neutral-300 p-3">
        <legend className="px-1 text-sm font-medium">Embeds (optional)</legend>
        <div>
          <label htmlFor="spotifyUrl" className="mb-1 block text-xs text-neutral-600">
            Spotify Link
          </label>
          <input
            id="spotifyUrl"
            name="spotifyUrl"
            type="url"
            placeholder="https://open.spotify.com/track/..."
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="soundcloudUrl" className="mb-1 block text-xs text-neutral-600">
            SoundCloud Link
          </label>
          <input
            id="soundcloudUrl"
            name="soundcloudUrl"
            type="url"
            placeholder="https://soundcloud.com/artist/track"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="youtubeUrl" className="mb-1 block text-xs text-neutral-600">
            YouTube Link
          </label>
          <input
            id="youtubeUrl"
            name="youtubeUrl"
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="youtubeUrl2" className="mb-1 block text-xs text-neutral-600">
            Second YouTube Link (optional)
          </label>
          <input
            id="youtubeUrl2"
            name="youtubeUrl2"
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
        </div>
        <p className="text-xs text-neutral-500">
          Track/video, album/playlist links -- each shows as an embedded player on the article page.
        </p>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>Categories</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border border-neutral-300 p-3">
          {categories.map((category) => (
            <label key={category.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="categoryIds"
                value={category.id}
                onChange={(e) => {
                  setCheckedCategoryIds((prev) =>
                    e.target.checked ? [...prev, category.id] : prev.filter((id) => id !== category.id)
                  );
                }}
              />
              {category.name}
            </label>
          ))}
        </div>
      </fieldset>

      {checkedCategoryIds.length > 1 ? (
        <div>
          <label htmlFor="primaryCategoryId" className={labelClass}>
            Primary category
          </label>
          <select id="primaryCategoryId" name="primaryCategoryId" className={inputClass}>
            {checkedCategoryIds.map((id) => {
              const category = categories.find((c) => c.id === id);
              return category ? (
                <option key={id} value={id}>
                  {category.name}
                </option>
              ) : null;
            })}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="tags" className={labelClass}>
          Tags (comma-separated)
        </label>
        <input id="tags" name="tags" list="existing-tags" placeholder="hip-hop, interviews, 2026" className={inputClass} />
        <datalist id="existing-tags">
          {existingTagNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-neutral-500">Existing tags will be reused; anything new gets created.</p>
      </div>

      <fieldset>
        <legend className={labelClass}>Editorial Type (optional)</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border border-neutral-300 p-3">
          {EDITORIAL_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="editorialTypes" value={type} />
              {EDITORIAL_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          Like categories, an article can have several. Controls which homepage rails (Fresh Heat, Face of the Heat,
          etc.) it can appear in.
        </p>
      </fieldset>

      <div className="flex items-center gap-6 border border-neutral-300 p-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isTrending" />
          Trending
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isEditorsPick" />
          Editor&rsquo;s Pick
        </label>
      </div>

      {canFeature ? (
        <div className="flex items-center gap-6 border border-neutral-300 p-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="isFeatured" />
            Feature on homepage
          </label>
          <div className="flex items-center gap-2">
            <label htmlFor="featuredOrder" className="text-sm text-neutral-600">
              Order
            </label>
            <input id="featuredOrder" name="featuredOrder" type="number" min={1} className="w-20 border border-neutral-300 px-2 py-1 text-sm" />
          </div>
        </div>
      ) : null}

      <details className="border border-neutral-300 p-3">
        <summary className="cursor-pointer text-sm font-medium">SEO (optional)</summary>
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor="seoTitle" className={labelClass}>
              SEO title
            </label>
            <input id="seoTitle" name="seoTitle" className={inputClass} />
          </div>
          <div>
            <label htmlFor="seoDescription" className={labelClass}>
              SEO description
            </label>
            <textarea id="seoDescription" name="seoDescription" rows={2} className={inputClass} />
          </div>
          <div>
            <label htmlFor="seoFocusKeyword" className={labelClass}>
              Focus keyword
            </label>
            <input id="seoFocusKeyword" name="seoFocusKeyword" className={inputClass} />
          </div>
        </div>
      </details>

      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <SubmitButton />
    </form>
  );
}
