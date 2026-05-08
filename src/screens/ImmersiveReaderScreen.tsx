import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  Share,
  Alert,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  ChevronLeft,
  Trash2,
} from "lucide-react-native";
import { COLORS, TYPOGRAPHY, SPACING, BORDER_RADIUS } from "../theme";
import { postService } from "../services";
import { useAuth } from "../context/AuthContext";
import {
  emitPostDeleted,
  subscribeToCommentAdded,
  subscribeToPostDeleted,
} from "../utils/postEvents";
import GlobalMuteButton from "../components/GlobalMuteButton";
import PostAudioPlayer from "../components/PostAudioPlayer";

const { width, height } = Dimensions.get("window");

const QUICK_SCROLL_THRESHOLD_MS = 2500;
const COMPLETE_READ_THRESHOLD_MS = 8000;

const ImmersivePost = ({
  post,
  navigation,
  onLike,
  onBookmark,
  onShare,
  onDelete,
  shouldPlayAudio,
}) => {
  const [loadingLike, setLoadingLike] = useState(false);
  const [loadingBookmark, setLoadingBookmark] = useState(false);

  const handleLike = async () => {
    if (loadingLike) {
      return;
    }

    setLoadingLike(true);
    try {
      await onLike(post.id);
    } catch (error) {
      Alert.alert(
        "Erreur",
        error instanceof Error ? error.message : "Impossible d'aimer ce post.",
      );
    } finally {
      setLoadingLike(false);
    }
  };

  const handleBookmark = async () => {
    if (loadingBookmark) {
      return;
    }

    setLoadingBookmark(true);
    try {
      await onBookmark(post.id);
    } catch (error) {
      Alert.alert(
        "Erreur",
        error instanceof Error
          ? error.message
          : "Impossible d'ajouter aux favoris.",
      );
    } finally {
      setLoadingBookmark(false);
    }
  };

  return (
    <View
      style={[
        styles.postContainer,
        { backgroundColor: post.background_color || COLORS.background },
      ]}
    >
      <View style={styles.topOverlay}>
        <View style={styles.contextBadge}>
          <Text style={styles.contextBadgeText}>
            {post.recommendation_bucket_label || "Pour toi"}
          </Text>
        </View>
        {post.genre_label && (
          <View style={styles.genreBadge}>
            <Text style={styles.genreBadgeText}>
              {post.genre_label.toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.centerContent}>
        <Text style={TYPOGRAPHY.immersive}>{post.content}</Text>
        <PostAudioPlayer
          audioUrl={post.audio_url}
          audioTitle={post.audio_title}
          audioDurationMs={post.audio_duration_ms}
          shouldPlay={shouldPlayAudio}
        />
      </View>

      <View style={styles.rightActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleLike}
          disabled={loadingLike}
        >
          <Heart
            color={post.user_has_liked ? COLORS.error : COLORS.text}
            fill={post.user_has_liked ? COLORS.error : "transparent"}
            size={32}
          />
          <Text style={styles.actionText}>{post.likes_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate("Comments", { postId: post.id })}
        >
          <MessageCircle color={COLORS.text} size={32} />
          <Text style={styles.actionText}>{post.comments_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleBookmark}
          disabled={loadingBookmark}
        >
          <Bookmark
            color={post.user_has_bookmarked ? COLORS.accent : COLORS.text}
            fill={post.user_has_bookmarked ? COLORS.accent : "transparent"}
            size={32}
          />
          <Text style={styles.actionText}>{post.bookmarks_count || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => onShare(post)}
        >
          <Share2 color={COLORS.text} size={32} />
        </TouchableOpacity>

        {onDelete ? (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onDelete(post)}
          >
            <Trash2 color={COLORS.error} size={32} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.bottomInfo}>
        <TouchableOpacity
          style={styles.authorRow}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate("UserProfile", {
              username: post.author_username,
            })
          }
        >
          <Image
            source={{
              uri:
                post.author_avatar ||
                `https://ui-avatars.com/api/?name=${post.author_name}&background=random`,
            }}
            style={styles.authorAvatar}
          />
          <View>
            <Text style={styles.authorName}>
              @
              {post.author_username ||
                post.author_name.toLowerCase().replace(" ", "_")}
            </Text>
            <Text style={styles.postMeta}>
              {post.created_at_formatted || "Maintenant"} • Original
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const ImmersiveReaderScreen = ({ route, navigation }) => {
  const { posts: initialPosts, initialIndex } = route.params;
  const { user } = useAuth();
  const isFocused = useIsFocused();
  const flatListRef = useRef(null);
  const [posts, setPosts] = useState(initialPosts);
  const [visiblePostId, setVisiblePostId] = useState(
    initialPosts?.[initialIndex]?.id || null,
  );
  const activePostRef = useRef(null);
  const viewedPostIdsRef = useRef(new Set());

  const safeInitialIndex = useMemo(() => {
    if (!Array.isArray(posts) || posts.length === 0) {
      return 0;
    }

    if (
      typeof initialIndex !== "number" ||
      initialIndex < 0 ||
      initialIndex >= posts.length
    ) {
      return 0;
    }

    return initialIndex;
  }, [initialIndex, posts]);

  const updatePost = async (postId, updater) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => (post.id === postId ? updater(post) : post)),
    );
  };

  const handleLike = async (postId) => {
    const response = await postService.likePost(postId);
    await updatePost(postId, (post) => ({
      ...post,
      user_has_liked: response.liked,
      likes_count: Math.max(
        0,
        (post.likes_count || 0) + (response.liked ? 1 : -1),
      ),
    }));
  };

  const handleBookmark = async (postId) => {
    const response = await postService.bookmarkPost(postId);
    await updatePost(postId, (post) => ({
      ...post,
      user_has_bookmarked: response.bookmarked,
      bookmarks_count: Math.max(
        0,
        (post.bookmarks_count || 0) + (response.bookmarked ? 1 : -1),
      ),
    }));
  };

  const handleShare = async (post) => {
    try {
      const result = await Share.share({
        message: `${post.content}\n\nPar @${post.author_username || post.author_name} sur TEXT`,
      });

      if (result?.action === Share.sharedAction) {
        await postService.trackShare(post.id, {
          completed_read: true,
          read_progress: 1,
          metadata: {
            source: "immersive_reader",
            recommendation_bucket: post.recommendation_bucket,
          },
        });
      }
    } catch {
      Alert.alert("Erreur", "Le partage n'a pas pu etre lance.");
    }
  };

  const handleDelete = (post) => {
    Alert.alert(
      "Supprimer le post",
      "Cette publication sera supprimee definitivement.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await postService.deletePost(post.id);
              emitPostDeleted(post.id);
            } catch (error) {
              Alert.alert(
                "Erreur",
                error instanceof Error
                  ? error.message
                  : "Impossible de supprimer ce post.",
              );
            }
          },
        },
      ],
    );
  };

  const flushActiveInteraction = async (nextPostId = null) => {
    const active = activePostRef.current;
    if (!active?.postId || active.postId === nextPostId) {
      return;
    }

    const elapsedMs = Math.max(Date.now() - active.startedAt, 0);
    const isQuickScroll = elapsedMs < QUICK_SCROLL_THRESHOLD_MS;
    const completedRead = elapsedMs >= COMPLETE_READ_THRESHOLD_MS;
    const readProgress = Math.min(
      1,
      Math.max(
        isQuickScroll ? 0.1 : 0.35,
        elapsedMs / COMPLETE_READ_THRESHOLD_MS,
      ),
    );

    try {
      if (isQuickScroll) {
        await postService.trackScroll(active.postId, {
          reading_time_ms: elapsedMs,
          read_progress: readProgress,
          completed_read: false,
          metadata: {
            source: "immersive_reader",
            recommendation_bucket: active.bucket,
          },
        });
      } else {
        const hasBeenViewed = viewedPostIdsRef.current.has(active.postId);
        await postService.trackView(active.postId, {
          reading_time_ms: elapsedMs,
          read_progress: readProgress,
          completed_read: completedRead,
          reread_count: hasBeenViewed ? 1 : 0,
          metadata: {
            source: "immersive_reader",
            recommendation_bucket: active.bucket,
          },
        });
      }
    } catch (error) {
      console.error("Erreur tracking interaction:", error);
    }

    viewedPostIdsRef.current.add(active.postId);
  };

  const startTrackingPost = (postId) => {
    const activePost = posts.find((item) => item.id === postId);
    if (!postId) {
      return;
    }

    if (activePostRef.current?.postId === postId || !activePost) {
      return;
    }

    activePostRef.current = {
      postId,
      bucket: activePost.recommendation_bucket || "targeted",
      startedAt: Date.now(),
    };
  };

  const handleViewableItemsChanged = useRef(({ viewableItems }) => {
    const firstVisible = viewableItems?.[0]?.item;
    if (!firstVisible?.id) {
      return;
    }

    const nextPostId = firstVisible.id;
    setVisiblePostId(nextPostId);
    flushActiveInteraction(nextPostId).catch(() => null);
    startTrackingPost(nextPostId);
  }).current;

  useEffect(() => {
    const initialPost = posts[safeInitialIndex];
    if (initialPost?.id) {
      startTrackingPost(initialPost.id);
    }

    return () => {
      flushActiveInteraction(null).catch(() => null);
    };
  }, []);

  useEffect(() => {
    const subscription = subscribeToCommentAdded(
      ({ postId, commentsCount }) => {
        updatePost(postId, (post) => ({
          ...post,
          comments_count: commentsCount ?? (post.comments_count || 0) + 1,
        }));
      },
    );

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const subscription = subscribeToPostDeleted(({ postId }) => {
      setPosts((currentPosts) => currentPosts.filter((post) => post.id !== postId));
      setVisiblePostId((currentVisiblePostId) =>
        currentVisiblePostId === postId ? null : currentVisiblePostId,
      );
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!posts.length) {
      navigation.goBack();
    }
  }, [navigation, posts]);

  const renderItem = ({ item }) => (
    <ImmersivePost
      post={item}
      navigation={navigation}
      onLike={handleLike}
      onBookmark={handleBookmark}
      onShare={handleShare}
      onDelete={
        item.author_username && item.author_username === user?.username
          ? handleDelete
          : null
      }
      shouldPlayAudio={isFocused && visiblePostId === item.id}
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <ChevronLeft color={COLORS.text} size={32} />
      </TouchableOpacity>
      <View style={styles.muteButton}>
        <GlobalMuteButton />
      </View>

      <FlatList
        ref={flatListRef}
        data={posts}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        initialScrollIndex={safeInitialIndex}
        getItemLayout={(data, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
        snapToInterval={height}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 80,
        }}
      />

      <View style={styles.loadingIndicator}>
        <Text style={styles.loadingText}>Next thought loading...</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  postContainer: {
    width,
    height,
    justifyContent: "center",
    paddingHorizontal: SPACING.xl,
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 10,
  },
  muteButton: {
    position: "absolute",
    top: 54,
    right: 20,
    zIndex: 10,
  },
  topOverlay: {
    position: "absolute",
    top: 60,
    width,
    alignItems: "center",
  },
  contextBadge: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  contextBadgeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  genreBadge: {
    backgroundColor: COLORS.tagBackground,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.tagBorder,
  },
  genreBadgeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  rightActions: {
    position: "absolute",
    right: 20,
    bottom: 150,
    alignItems: "center",
  },
  actionButton: {
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  actionText: {
    color: COLORS.text,
    fontSize: 12,
    marginTop: SPACING.xs,
    fontWeight: "600",
  },
  bottomInfo: {
    position: "absolute",
    bottom: 60,
    left: 20,
    right: 80,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  authorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  authorName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },
  postMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  loadingIndicator: {
    position: "absolute",
    bottom: 20,
    width,
    alignItems: "center",
    opacity: 0.3,
  },
  loadingText: {
    color: COLORS.text,
    fontSize: 14,
    fontStyle: "italic",
  },
});

export default ImmersiveReaderScreen;
