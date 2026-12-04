# Book a meeting

A page that needs booking pages from cal.miragon.io imports the component itself; the theme does not register it.

<script setup>
import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"

const contacts = [
  { name: "Ada Example", role: "Process Development", calUser: "ada-example" },
  { name: "Grace Example", role: "IT Architecture", calUser: "grace-example" },
]
</script>

<CalBooking :people="contacts" />
