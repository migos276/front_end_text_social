import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  RefreshControl,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { COLORS, SPACING } from "../theme";
import GlobalMuteButton from "../components/GlobalMuteButton";
import PostItem from "../components/PostItem";
import { postService } from "../services";
import {
  subscribeToCommentAdded,
  subscribeToPostCreated,
  subscribeToPostDeleted,
} from "../utils/postEvents";

const { height } = Dimensions.get("window");
const QUICK_SCROLL_THRESHOLD_MS = 2500;
const COMPLETE_READ_THRESHOLD_MS = 8000;

const HomeScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const tabBarHeight = useBottomTabBarHeight();
  const itemHeight = height - tabBarHeight;

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visiblePostId, setVisiblePostId] = useState(null);
  const activePostRef = useRef(null);
  const viewedPostIdsRef = useRef(new Set());
  const listRef = useRef(null);

  const fetchPosts = async () => {
    try {
      const data = await postService.getFeed();
      setPosts(data.results || []);
    } catch (error) {
      console.error("Erreur fetchPosts:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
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
    const subscription = subscribeToPostCreated((createdPost) => {
      setPosts((currentPosts) => {
        const filteredPosts = currentPosts.filter(
          (post) => post.id !== createdPost.id,
        );
        return [createdPost, ...filteredPosts];
      });
      setVisiblePostId(createdPost.id);
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const subscription = subscribeToPostDeleted(({ postId }) => {
      setPosts((currentPosts) => currentPosts.filter((post) => post.id !== postId));

      if (visiblePostId === postId) {
        setVisiblePostId((currentVisibleId) => {
          if (currentVisibleId !== postId) {
            return currentVisibleId;
          }

          const nextPost = posts.find((post) => post.id !== postId);
          return nextPost?.id || null;
        });
      }
    });

    return () => subscription.remove();
  }, [posts, visiblePostId]);

  const updatePost = (postId, updater) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => (post.id === postId ? updater(post) : post)),
    );
  };

  const handleLike = async (postId) => {
    try {
      const response = await postService.likePost(postId);
      updatePost(postId, (post) => ({
        ...post,
        user_has_liked: response.liked,
        likes_count: Math.max(
          0,
          (post.likes_count || 0) + (response.liked ? 1 : -1),
        ),
      }));
    } catch (error) {
      Alert.alert(
        "Erreur",
        error instanceof Error ? error.message : "Impossible d'aimer ce post.",
      );
    }
  };

  const handleBookmark = async (postId) => {
    try {
      const response = await postService.bookmarkPost(postId);
      updatePost(postId, (post) => ({
        ...post,
        user_has_bookmarked: response.bookmarked,
        bookmarks_count: Math.max(
          0,
          (post.bookmarks_count || 0) + (response.bookmarked ? 1 : -1),
        ),
      }));
    } catch (error) {
      Alert.alert(
        "Erreur",
        error instanceof Error
          ? error.message
          : "Impossible d'ajouter aux favoris.",
      );
    }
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
            source: "home_feed",
            recommendation_bucket: post.recommendation_bucket,
          },
        });
      }
    } catch {
      Alert.alert("Erreur", "Le partage n'a pas pu etre lance.");
    }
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
            source: "home_feed",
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
            source: "home_feed",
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
    if (!postId || activePostRef.current?.postId === postId || !activePost) {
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
    if (posts[0]?.id && !activePostRef.current) {
      startTrackingPost(posts[0].id);
    }
  }, [posts]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const contentContainerStyle = useMemo(
    () => ({
      paddingBottom: tabBarHeight,
    }),
    [tabBarHeight],
  );

  if (!loading && posts.length === 0) {
    return (
      <View style={styles.emptyScreen}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.emptyTitle}>Ton feed est pret a apprendre.</Text>
        <Text style={styles.emptyText}>
          Lis quelques publications et le scroll "Pour toi" deviendra plus
          précis.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <FlatList
        ref={listRef}
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <PostItem
            post={item}
            itemHeight={itemHeight}
            navigation={navigation}
            onLike={handleLike}
            onBookmark={handleBookmark}
            onShare={handleShare}
            shouldPlayAudio={isFocused && visiblePostId === item.id}
          />
        )}
        pagingEnabled
        snapToInterval={itemHeight}
        snapToAlignment="start"
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        getItemLayout={(data, index) => ({
          length: itemHeight,
          offset: itemHeight * index,
          index,
        })}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 80,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.text}
            progressViewOffset={insets.top + 16}
          />
        }
        contentContainerStyle={contentContainerStyle}
        ListEmptyComponent={
          loading ? (
            <View
              style={[
                styles.slide,
                styles.loadingSlide,
                { height: itemHeight },
              ]}
            >
              <Text style={styles.loadingText}>Chargement du feed...</Text>
            </View>
          ) : null
        }
      />
      <View style={[styles.muteButton, { top: insets.top + 16 }]}>
        <GlobalMuteButton />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  slide: {
    width: "100%",
    justifyContent: "center",
    paddingHorizontal: SPACING.xl,
  },
  emptyScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: SPACING.md,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 24,
  },
  loadingSlide: {
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  muteButton: {
    position: "absolute",
    left: SPACING.md,
    alignItems: "flex-start",
  },
});

export default HomeScreen;
