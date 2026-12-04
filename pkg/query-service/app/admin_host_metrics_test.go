package app

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestGetHostMetrics(t *testing.T) {
	aH := &APIHandler{
		logger: slog.Default(),
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/host-metrics", nil)
	w := httptest.NewRecorder()

	aH.getHostMetrics(w, req)

	resp := w.Result()
	defer resp.Body.Close()

	assert.Equal(t, http.StatusOK, resp.StatusCode)

	var result AdminHostMetricsResponse
	err := json.NewDecoder(resp.Body).Decode(&result)
	require.NoError(t, err)

	// Verify System Info
	assert.NotEmpty(t, result.System.OS)
	assert.NotEmpty(t, result.System.Hostname)

	// Verify CPU Info
	assert.GreaterOrEqual(t, result.CPU.CoresLogical, 1)

	// Verify Memory Info
	assert.Greater(t, result.Memory.TotalBytes, uint64(0))

	// Verify Disks Info
	assert.NotNil(t, result.Disks)
}

func TestAggregateStorage(t *testing.T) {
	disks := []HostDiskUsage{
		{Device: "/dev/disk3s1s1", Mountpoint: "/", TotalBytes: 1000, UsedBytes: 650, FreeBytes: 350},
		{Device: "/dev/disk3s6", Mountpoint: "/System/Volumes/VM", TotalBytes: 1000, UsedBytes: 650, FreeBytes: 350},
		{Device: "/dev/disk3s5", Mountpoint: "/System/Volumes/Data", TotalBytes: 1000, UsedBytes: 650, FreeBytes: 350},
		{Device: "/dev/disk4s1", Mountpoint: "/Volumes/External", TotalBytes: 500, UsedBytes: 100, FreeBytes: 400},
	}

	total, used, free := aggregateStorage(disks)

	assert.Equal(t, uint64(1500), total)
	assert.Equal(t, uint64(750), used)
	assert.Equal(t, uint64(750), free)
}
