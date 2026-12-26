<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { connect } from '@/utils/connection/connection';
import { parseForumUrl } from '@/utils/connection/forum-url';
import { loadGroups } from '@/utils/scraper/group';

// Only shows whether the connection works, until there is a real UI
const status = ref('Loading your groups…');

onMounted(async () => {
  const parameters = new URLSearchParams(location.search);

  try {
    const forumUrl = parseForumUrl(parameters.get('url') ?? '');
    const { loadPage } = connect(Number(parameters.get('tab')), forumUrl);
    const { items, warnings } = await loadGroups(forumUrl, loadPage);
    status.value = `${forumUrl.hostname}: ${items.length} groups found, ${warnings.length} could not be read`;
  } catch (error) {
    status.value = String(error);
  }
});
</script>

<template>
  <h1>Post Exporter</h1>
  <p>Keep the forum tab open.</p>
  <p id="status">{{ status }}</p>
</template>
