<script setup>
const route = useRoute()
const { data, error } = await useFetch('/api/project', { query: { slug: route.params.slug } })
if (error.value) throw createError(error.value)
</script>

<template>
  <main>
    <h1>{{ data.project.title }}</h1>
    <p>{{ data.project.partner }}</p>
  </main>
</template>
