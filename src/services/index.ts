import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import api, { API_BASE_URL } from "./api";

const getApiOrigin = () => API_BASE_URL.replace(/\/api\/?$/, "");

const GENRE_LABELS = {
  horror: "Horreur",
  funny: "Drole",
  story: "Histoire",
  thought: "Pensee",
  other: "Autre",
};

const RECOMMENDATION_BUCKET_LABELS = {
  targeted: "Pour toi",
  popular: "Tendance",
  exploration: "Exploration",
  wildcard: "Surprise",
  viral: "Viral",
};

const DEFAULT_POST_BACKGROUND = "#1A1A1A";
const MAX_AUDIO_FILE_SIZE = 10 * 1024 * 1024;
const MAX_AUDIO_DURATION_MS = 10 * 60 * 1000;
const MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

const buildPostPayload = async (postData) => {
  const normalizedGenre =
    GENRE_TO_API[postData.genre] || postData.genre || "other";
  const normalizedBackgroundColor =
    typeof postData.background_color === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(postData.background_color)
      ? postData.background_color
      : DEFAULT_POST_BACKGROUND;
  const normalizedTags = Array.isArray(postData.tags) ? postData.tags : [];

  if (!postData.audioAsset?.uri) {
    const { audioAsset, ...rest } = postData;
    return {
      payload: {
        ...rest,
        genre: normalizedGenre,
        tags: normalizedTags,
        background_color: normalizedBackgroundColor,
      },
      isMultipart: false,
    };
  }

  const fileInfo = await FileSystem.getInfoAsync(postData.audioAsset.uri);
  if (!fileInfo.exists) {
    throw new Error("Le fichier audio selectionne est introuvable.");
  }
  if ((postData.audioAsset.size || fileInfo.size || 0) > MAX_AUDIO_FILE_SIZE) {
    throw new Error("Le fichier audio ne doit pas depasser 10 Mo.");
  }
  if ((postData.audioAsset.durationMs || 0) > MAX_AUDIO_DURATION_MS) {
    throw new Error("La duree audio ne doit pas depasser 10 minutes.");
  }

  const formData = new FormData();
  formData.append("content", postData.content || "");
  formData.append("genre", normalizedGenre);
  formData.append("background_color", normalizedBackgroundColor);
  formData.append("tags", JSON.stringify(normalizedTags));
  formData.append("audio_title", postData.audioAsset.name || "Ambiance audio");
  formData.append(
    "audio_duration_ms",
    String(postData.audioAsset.durationMs || 0),
  );
  formData.append("audio_file", {
    uri: postData.audioAsset.uri,
    name: postData.audioAsset.name || `audio-${Date.now()}.mp3`,
    type: postData.audioAsset.mimeType || "audio/mpeg",
  });

  return {
    payload: formData,
    isMultipart: true,
  };
};

const GENRE_TO_API = {
  Horreur: "horror",
  Drole: "funny",
  Drôle: "funny",
  Histoire: "story",
  Pensee: "thought",
  Pensée: "thought",
  Poesie: "other",
  Poésie: "other",
  Autre: "other",
};

const toAbsoluteUrl = (value) => {
  if (!value) {
    return null;
  }

  if (
    String(value).startsWith("http://") ||
    String(value).startsWith("https://")
  ) {
    return value;
  }

  return `${getApiOrigin()}${value}`;
};

const formatRelativeTime = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diffInSeconds = Math.max(
    1,
    Math.floor((Date.now() - date.getTime()) / 1000),
  );

  if (diffInSeconds < 60) {
    return "A l'instant";
  }
  if (diffInSeconds < 3600) {
    return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
  }
  if (diffInSeconds < 86400) {
    return `Il y a ${Math.floor(diffInSeconds / 3600)} h`;
  }

  return `Il y a ${Math.floor(diffInSeconds / 86400)} j`;
};

const getErrorMessage = (error, fallbackMessage) => {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return "Le serveur met trop de temps a repondre. Verifie ta connexion et reessaie.";
    }

    if (!error.response) {
      return `Impossible de joindre le serveur Django. Verifie que le telephone et la machine Kali sont sur le meme reseau Wi-Fi et que le backend tourne sur ${getApiOrigin()}.`;
    }

    const data = error.response.data;

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (typeof data?.error === "string") {
      return data.error;
    }

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (data && typeof data === "object") {
      const firstValue = Object.values(data).find(
        (value) => Array.isArray(value) || typeof value === "string",
      );

      if (Array.isArray(firstValue) && firstValue.length > 0) {
        return String(firstValue[0]);
      }

      if (typeof firstValue === "string") {
        return firstValue;
      }
    }
  }

  return fallbackMessage;
};

const createServiceError = (error, fallbackMessage) => {
  const serviceError = new Error(getErrorMessage(error, fallbackMessage));
  serviceError.cause = error;
  return serviceError;
};

const normalizeUser = (user) => {
  if (!user) {
    return null;
  }

  return {
    ...user,
    avatar: toAbsoluteUrl(user.avatar),
    handle: user.username ? `@${user.username}` : null,
  };
};

const normalizeComment = (comment) => {
  const author = normalizeUser(comment.author);

  return {
    ...comment,
    author,
    author_id: author?.id ?? null,
    author_name: author?.username || "Utilisateur",
    author_avatar: author?.avatar,
    text: comment.content,
    created_at_formatted: formatRelativeTime(comment.created_at),
  };
};

const normalizePost = (post) => {
  const author = normalizeUser(post.author);
  const comments = Array.isArray(post.comments)
    ? post.comments.map(normalizeComment)
    : [];
  const normalizedTags = Array.isArray(post.tags)
    ? post.tags
        .map((tag) => {
          if (typeof tag === "string") {
            return tag;
          }
          return tag?.name || "";
        })
        .filter(Boolean)
    : [];

  return {
    ...post,
    background_color:
      typeof post.background_color === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(post.background_color)
        ? post.background_color
        : DEFAULT_POST_BACKGROUND,
    author,
    author_id: author?.id ?? null,
    author_name: author?.username || "Utilisateur",
    author_username: author?.username || null,
    author_avatar: author?.avatar,
    comments,
    tags: normalizedTags,
    audio_url: toAbsoluteUrl(post.audio_url || post.audio_file),
    audio_title: post.audio_title || "",
    audio_duration_ms: Number(post.audio_duration_ms || 0),
    genre_label: GENRE_LABELS[post.genre] || post.genre,
    recommendation_bucket: post.recommendation_bucket || "targeted",
    recommendation_bucket_label:
      RECOMMENDATION_BUCKET_LABELS[post.recommendation_bucket] || "Pour toi",
    created_at_formatted: formatRelativeTime(post.created_at),
  };
};

const unwrapResults = (payload, normalizer) => {
  const items = Array.isArray(payload?.results)
    ? payload.results
    : Array.isArray(payload)
      ? payload
      : [];
  const results = normalizer ? items.map(normalizer) : items;

  if (payload && !Array.isArray(payload)) {
    return {
      ...payload,
      results,
    };
  }

  return results;
};

export const authService = {
  login: async (email, password) => {
    try {
      const response = await api.post("/auth/login/", { email, password });
      const user = normalizeUser(response.data.user);

      if (response.data.access) {
        await AsyncStorage.setItem("access_token", response.data.access);
        await AsyncStorage.setItem("refresh_token", response.data.refresh);
      }

      if (user) {
        await AsyncStorage.setItem("user", JSON.stringify(user));
      }

      return {
        ...response.data,
        user,
      };
    } catch (error) {
      throw createServiceError(
        error,
        "La connexion a echoue. Verifie tes identifiants puis reessaie.",
      );
    }
  },

  register: async (userData) => {
    try {
      const payload = {
        ...userData,
        password2: userData.password2 || userData.password,
      };

      const response = await api.post("/auth/register/", payload);
      return {
        ...response.data,
        user: normalizeUser(response.data.user),
      };
    } catch (error) {
      throw createServiceError(
        error,
        "L'inscription a echoue. Verifie le reseau et les informations saisies.",
      );
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout/");
    } catch {
      // Le nettoyage local reste prioritaire si le reseau tombe.
    }

    await AsyncStorage.multiRemove(["access_token", "refresh_token", "user"]);
  },

  getCurrentUser: async () => {
    const token = await AsyncStorage.getItem("access_token");
    if (!token) {
      return null;
    }

    try {
      const response = await api.get("/auth/me/");
      const user = normalizeUser(response.data);

      if (user) {
        await AsyncStorage.setItem("user", JSON.stringify(user));
      }

      return user;
    } catch {
      const storedUser = await AsyncStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    }
  },
};

export const postService = {
  mapGenreToApi: (genreLabel) => GENRE_TO_API[genreLabel] || "other",

  getPosts: async (page = 1) => {
    const response = await api.get(`/posts/?page=${page}`);
    return unwrapResults(response.data, normalizePost);
  },

  getFeed: async (page = 1) => {
    const response = await api.get(`/feed/?page=${page}`);
    return unwrapResults(response.data, normalizePost);
  },

  getFeedProfile: async () => {
    const response = await api.get("/feed/profile/");
    return response.data;
  },

  searchPosts: async (query) => {
    const trimmedQuery = String(query || "").trim();
    if (!trimmedQuery) {
      return [];
    }

    const response = await api.get(`/posts/?search=${encodeURIComponent(trimmedQuery)}`);
    const payload = unwrapResults(response.data, normalizePost);
    return Array.isArray(payload) ? payload : payload.results;
  },

  createPost: async (postData) => {
    try {
      const { payload, isMultipart } = await buildPostPayload(postData);
      const response = await api.post("/posts/", payload, isMultipart ? {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      } : undefined);
      return normalizePost(response.data);
    } catch (error) {
      throw createServiceError(
        error,
        "La publication a echoue. Verifie le texte et le genre choisis.",
      );
    }
  },

  likePost: async (postId) => {
    const response = await api.post(`/posts/${postId}/like/`);
    return response.data;
  },

  bookmarkPost: async (postId) => {
    const response = await api.post(`/posts/${postId}/bookmark/`);
    return response.data;
  },

  trackInteraction: async (postId, interactionData) => {
    const response = await api.post(
      `/posts/${postId}/interact/`,
      interactionData,
    );
    return response.data;
  },

  trackView: async (postId, payload = {}) => {
    return postService.trackInteraction(postId, {
      signal: "view",
      ...payload,
    });
  },

  trackScroll: async (postId, payload = {}) => {
    return postService.trackInteraction(postId, {
      signal: "scroll",
      is_quick_scroll: true,
      ...payload,
    });
  },

  trackShare: async (postId, payload = {}) => {
    return postService.trackInteraction(postId, {
      signal: "share",
      ...payload,
    });
  },

  deletePost: async (postId) => {
    const response = await api.delete(`/posts/${postId}/`);
    return response.data;
  },
};

export const commentService = {
  getComments: async (postId) => {
    const response = await api.get(`/posts/${postId}/comments/`);
    const payload = unwrapResults(response.data, normalizeComment);
    return Array.isArray(payload) ? payload : payload.results;
  },

  addComment: async (postId, text) => {
    try {
      const response = await api.post(`/posts/${postId}/add_comment/`, {
        content: text,
      });
      return normalizeComment(response.data);
    } catch (error) {
      throw createServiceError(error, "Le commentaire n'a pas pu etre envoye.");
    }
  },
};

export const userService = {
  searchUsers: async (query) => {
    const trimmedQuery = String(query || "").trim();
    if (!trimmedQuery) {
      return [];
    }

    const response = await api.get(`/users/?search=${encodeURIComponent(trimmedQuery)}`);
    const payload = unwrapResults(response.data, normalizeUser);
    return Array.isArray(payload) ? payload : payload.results;
  },

  getProfile: async (username) => {
    if (!username) {
      return null;
    }

    const response = await api.get(`/users/${username}/`);
    return normalizeUser(response.data);
  },

  getUserPosts: async (username) => {
    const response = await api.get(`/users/${username}/posts/`);
    const payload = unwrapResults(response.data, normalizePost);
    return Array.isArray(payload) ? payload : payload.results;
  },

  getMe: async () => {
    const response = await api.get("/auth/me/");
    return normalizeUser(response.data);
  },

  updateProfile: async (profileData) => {
    const response = await api.patch("/auth/me/", profileData);
    return normalizeUser(response.data);
  },

  updateProfileAvatar: async (asset) => {
    if (!asset?.uri) {
      throw new Error("Aucune image de profil n'a ete selectionnee.");
    }

    const fileInfo = await FileSystem.getInfoAsync(asset.uri);
    if (!fileInfo.exists) {
      throw new Error("L'image selectionnee est introuvable.");
    }

    const mimeType = asset.mimeType || asset.type || "image/jpeg";
    if (!ALLOWED_AVATAR_MIME_TYPES.includes(mimeType)) {
      throw new Error("La photo de profil doit etre au format JPG, PNG ou WEBP.");
    }

    if ((asset.fileSize || fileInfo.size || 0) > MAX_AVATAR_FILE_SIZE) {
      throw new Error("La photo de profil ne doit pas depasser 5 Mo.");
    }

    const formData = new FormData();
    formData.append("avatar_file", {
      uri: asset.uri,
      name: asset.fileName || asset.name || `avatar-${Date.now()}.jpg`,
      type: mimeType,
    });

    const response = await api.patch("/auth/me/", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return normalizeUser(response.data);
  },

  follow: async (username) => {
    const response = await api.post(`/users/${username}/follow/`);
    return {
      ...response.data,
      action: response.status === 201 ? "followed" : "unfollowed",
    };
  },

  getFollowers: async (username) => {
    const response = await api.get(`/users/${username}/followers/`);
    return unwrapResults(response.data, null);
  },
};
