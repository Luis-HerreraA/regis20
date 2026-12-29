import axiosClient from './axiosClient'

const resource = '/api/v1/destruction_summaries'

export default {
  getAll() {
    return axiosClient.get(resource)
  },

  getById(id) {
    return axiosClient.get(`${resource}/${id}`)
  },

  getEligibleHeaders(params = {}) {
    return axiosClient.get(`${resource}/eligible-headers`, { params })
  },

  getAllPaginated(params = {}) {
    return axiosClient.get(`${resource}/getAllPaginated`, { params })
  },

  getTraceability(id) {
    return axiosClient.get(`${resource}/${id}/traceability`)
  },

  create(data) {
    return axiosClient.post(resource, data)
  },

  emit(id, data = {}) {
    return axiosClient.post(`${resource}/${id}/emit`, data)
  },

  annul(id, data = {}) {
    return axiosClient.post(`${resource}/${id}/annul`, data)
  },

  update(id, data) {
    return axiosClient.put(`${resource}/${id}`, data)
  },

  delete(id) {
    return axiosClient.delete(`${resource}/${id}`)
  },
}
