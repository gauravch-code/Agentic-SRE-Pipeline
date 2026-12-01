# Compile natively and cross-compile for the target; emulated Go builds can hang.
FROM --platform=$BUILDPLATFORM golang:1.25-alpine AS build
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o /detector .

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /detector /detector
USER 65532
ENTRYPOINT ["/detector"]
