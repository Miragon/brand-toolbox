# Book a meeting

A page that needs booking pages from cal.miragon.io imports the component itself; the theme does not register it.

<script setup>
import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"

const contacts = [
  {
    name: "Ada Example",
    role: "Process Development",
    calUser: "ada-example",
    events: [{ slug: "15min", label: "15 min" }, { slug: "30min", label: "30 min" }],
  },
  { name: "Grace Example", role: "IT Architecture", calUser: "grace-example", events: [{ slug: "30min", label: "30 min" }] },
]
</script>

<CalBooking :people="contacts" />
