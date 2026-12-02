<script setup>
const { data } = await useFetch('/api/projects')
</script>

<template>
  <main>
    <h1>Projects</h1>
    <NuxtLink v-for="project in data.projects" :key="project.slug" :to="'/projects/' + project.slug">{{ project.title }}</NuxtLink>
  </main>
</template>
